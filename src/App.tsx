import { useCallback, useEffect, useMemo, useState } from 'react';
import ConfirmDialog from './components/ConfirmDialog';
import DemoBanner from './components/DemoBanner';
import ModelView from './components/ModelView';
import RecordView from './components/RecordView';
import StorageNoticeBar from './components/StorageNoticeBar';
import TopNav, { type AppTab } from './components/TopNav';
import TodayView from './components/TodayView';
import type { RecordPrefill } from './components/SessionForm';
import type { DemoScenarioId } from './data/scenarios';
import { getTrainingDecision } from './engine/decision';
import { simulateBodyState } from './engine/simulator';
import {
  clampDeltaHours,
  lockAnchor,
  MAX_DELTA_HOURS,
  PLAY_STEP_MS,
  resolveSimulationNow,
} from './lib/previewClock';
import { getBrowserStorage, type StorageLike } from './lib/storage';
import {
  clearMyData,
  createInitialAppState,
  deleteSession,
  dismissNotice,
  enterDemo,
  exitDemo,
  importBackup,
  resetDemo,
  saveSession,
  selectActiveIgnored,
  selectActiveScenario,
  selectActiveSessions,
  switchDemoScenario,
  toggleIgnoredCoverageMuscle,
  updateLifestyleScenario,
} from './state/appState';
import type { LifestyleScenario, MuscleId, WorkoutSession } from './types/myopulse';

interface AppProps {
  /** 可注入时钟与存储适配器：领域纯函数不直接读取 Date.now()。 */
  clock?: () => number;
  storage?: StorageLike | null;
}

export default function App({ clock = Date.now, storage }: AppProps) {
  const [resolvedStorage] = useState<StorageLike | null>(() => storage === undefined ? getBrowserStorage() : storage);
  const [appState, setAppState] = useState(() => createInitialAppState(resolvedStorage, clock()));

  const [tab, setTab] = useState<AppTab>('today');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleId>('chest');
  const [prefill, setPrefill] = useState<RecordPrefill | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // ---- 时钟锚点（补丁第 6 节）----
  const [realNowMs, setRealNowMs] = useState(() => clock());
  const [deltaHours, setDeltaHours] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [previewAnchorMs, setPreviewAnchorMs] = useState<number | null>(null);

  useEffect(() => {
    const handleFocus = () => setRealNowMs(clock());
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [clock]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setDeltaHours((current) => {
        if (current >= MAX_DELTA_HOURS) {
          setPlaying(false);
          return MAX_DELTA_HOURS;
        }
        return current + 1;
      });
    }, PLAY_STEP_MS);
    return () => clearInterval(timer);
  }, [playing]);

  const handleDeltaChange = useCallback((hours: number) => {
    const next = clampDeltaHours(hours);
    setDeltaHours(next);
    if (next > 0) {
      setPreviewAnchorMs((anchor) => lockAnchor(anchor, realNowMs));
    } else {
      setPlaying(false);
      setPreviewAnchorMs(null);
      setRealNowMs(clock());
    }
  }, [clock, realNowMs]);

  const handlePlayToggle = useCallback(() => {
    setPlaying((current) => {
      if (!current) {
        setPreviewAnchorMs((anchor) => lockAnchor(anchor, realNowMs));
        setDeltaHours((delta) => (delta >= MAX_DELTA_HOURS ? 0 : delta));
      }
      return !current;
    });
  }, [realNowMs]);

  const handleBackToNow = useCallback(() => {
    setPlaying(false);
    setDeltaHours(0);
    setPreviewAnchorMs(null);
    setRealNowMs(clock());
  }, [clock]);

  // ---- 派生状态：推演用锚点，覆盖永远用真实时间 ----
  const activeSessions = selectActiveSessions(appState);
  const activeScenario = selectActiveScenario(appState);
  const activeIgnored = selectActiveIgnored(appState);
  const simulationNowMs = resolveSimulationNow(realNowMs, previewAnchorMs);

  const simulation = useMemo(
    () => simulateBodyState(activeSessions, activeScenario, simulationNowMs, deltaHours),
    [activeSessions, activeScenario, simulationNowMs, deltaHours],
  );
  const decision = useMemo(() => getTrainingDecision(simulation, activeScenario), [simulation, activeScenario]);

  // ---- 全局动作 ----
  const handleSaveSession = useCallback((session: WorkoutSession): boolean => {
    const next = saveSession(appState, session, resolvedStorage, clock());
    setAppState(next);
    // 新记录的 performedAt 可能略晚于启动时采样的 realNowMs；保存后刷新真实时钟，
    // 保证推演过滤与覆盖窗口立即包含刚录入的记录（预览锚点保持锁定，不受影响）。
    setRealNowMs(clock());
    return next.mode === 'demo' || next.storageStatus === 'ok';
  }, [appState, resolvedStorage, clock]);

  const handleDeleteSession = useCallback((sessionId: string) => {
    setAppState((current) => deleteSession(current, sessionId, resolvedStorage, clock()));
  }, [resolvedStorage, clock]);

  const handleScenarioChange = useCallback((scenario: LifestyleScenario) => {
    setAppState((current) => updateLifestyleScenario(current, scenario, resolvedStorage, clock()));
  }, [resolvedStorage, clock]);

  const handleToggleIgnored = useCallback((muscleId: MuscleId) => {
    setAppState((current) => toggleIgnoredCoverageMuscle(current, muscleId, resolvedStorage, clock()));
  }, [resolvedStorage, clock]);

  const handleEnterDemo = useCallback((scenarioId: DemoScenarioId) => {
    setRealNowMs(clock());
    setAppState((current) =>
      current.mode === 'demo'
        ? switchDemoScenario(current, scenarioId)
        : enterDemo(current, scenarioId, clock()),
    );
  }, [clock]);

  const handleImportBackup = useCallback((json: string): boolean => {
    const next = importBackup(appState, json, resolvedStorage, clock());
    setAppState(next);
    return next.storageStatus === 'ok' && next.notice === null;
  }, [appState, resolvedStorage, clock]);

  const bringExerciseToForm = useCallback((exerciseId: string) => {
    setPrefill({ exerciseId, token: clock() });
    setTab('record');
  }, [clock]);

  const bringMuscleToForm = useCallback((muscleId: MuscleId) => {
    setSelectedMuscle(muscleId);
    setPrefill({ muscleId, token: clock() });
    setTab('record');
  }, [clock]);

  return (
    <div className="min-h-screen">
      <TopNav
        tab={tab}
        mode={appState.mode}
        onTabChange={setTab}
        onEnterDemo={handleEnterDemo}
        onClearMyData={() => setClearConfirmOpen(true)}
      />

      {appState.notice && (
        <StorageNoticeBar notice={appState.notice} onDismiss={() => setAppState(dismissNotice)} />
      )}

      {appState.mode === 'demo' && appState.demo && (
        <DemoBanner
          demo={appState.demo}
          onExit={() => setAppState(exitDemo)}
          onReset={() => setAppState(resetDemo)}
        />
      )}

      <main className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6">
        {tab === 'today' && (
          <TodayView
            simulation={simulation}
            decision={decision}
            scenario={activeScenario}
            deltaHours={deltaHours}
            playing={playing}
            selectedMuscle={selectedMuscle}
            onSelectMuscle={setSelectedMuscle}
            onRecordMuscle={bringMuscleToForm}
            onRecordExercise={bringExerciseToForm}
            onScenarioChange={handleScenarioChange}
            onDeltaChange={handleDeltaChange}
            onPlayToggle={handlePlayToggle}
            onBackToNow={handleBackToNow}
          />
        )}
        {tab === 'record' && (
          <RecordView
            isDemo={appState.mode === 'demo'}
            nowMs={realNowMs}
            clock={clock}
            prefill={prefill}
            activeSessions={activeSessions}
            activeScenario={activeScenario}
            activeIgnored={activeIgnored}
            liveState={appState.live}
            onSaveSession={handleSaveSession}
            onDeleteSession={handleDeleteSession}
            onToggleIgnored={handleToggleIgnored}
            onImportBackup={handleImportBackup}
          />
        )}
        {tab === 'model' && (
          <ModelView simulation={simulation} scenario={activeScenario} />
        )}
      </main>

      <footer className="mx-auto max-w-[1400px] px-4 pb-6 pt-2 text-[11px] leading-relaxed text-slate-600 sm:px-6">
        启发式情景推演工具，非生理测量或医疗诊断。数据仅保存在本机浏览器；v2.3 不读取、不迁移 v2.2 旧数据。
      </footer>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="清空我的数据？"
        confirmLabel="确认清空"
        danger
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          setAppState((current) => clearMyData(current, resolvedStorage));
          setClearConfirmOpen(false);
        }}
      >
        <p>
          将删除本机保存的全部训练记录、生活情景与暂不关注列表（仅本应用 v2.3 的 3 个存储 key，不影响其他应用数据）。
          此操作不可撤销，建议先导出 JSON 备份。
        </p>
      </ConfirmDialog>
    </div>
  );
}