import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ConfirmDialog from './components/ConfirmDialog';
import DemoBanner from './components/DemoBanner';
import ModelView from './components/ModelView';
import QuickRecordDrawer, { type DrawerRequest } from './components/QuickRecordDrawer';
import StorageNoticeBar from './components/StorageNoticeBar';
import Toaster from './components/Toaster';
import TopNav, { type AppTab } from './components/TopNav';
import TodayView from './components/TodayView';
import TrainingCalendar from './components/TrainingCalendar';
import type { DemoScenarioId } from './data/scenarios';
import { getTrainingDecision } from './engine/decision';
import { simulateBodyState } from './engine/simulator';
import {
  calendarDefaultPerformedAtMs,
  clampDeltaHours,
  localDayKey,
  lockAnchor,
  MAX_DELTA_HOURS,
  PLAY_STEP_MS,
  resolveSimulationNow,
} from './lib/previewClock';
import { getBrowserStorage, type StorageLike } from './lib/storage';
import { useFocusTrap } from './lib/useFocusTrap';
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
  const [modelOpen, setModelOpen] = useState(false);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleId>('chest');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const modelRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(modelOpen, modelRef);

  // ---- 全局快捷记录抽屉 ----
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerInstant, setDrawerInstant] = useState(false);
  const [drawerRequest, setDrawerRequest] = useState<DrawerRequest | null>(null);
  const [previewPrimaryIds, setPreviewPrimaryIds] = useState<MuscleId[]>([]);
  const [previewSecondaryIds, setPreviewSecondaryIds] = useState<MuscleId[]>([]);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<string | null>(null);

  /** 日历页 + 选中“过去日期”时，顶栏入口的新记录默认发生时间；今天/未来/其他视图均为 null（刚刚）。 */
  const defaultPerformedAtMs = useMemo(() => {
    if (tab !== 'calendar' || !selectedCalendarDay) return null;
    if (selectedCalendarDay >= localDayKey(clock())) return null;
    return calendarDefaultPerformedAtMs(selectedCalendarDay, clock());
  }, [tab, selectedCalendarDay, clock]);

  const handlePreviewChange = useCallback((primaryIds: MuscleId[], secondaryIds: MuscleId[]) => {
    setPreviewPrimaryIds(primaryIds);
    setPreviewSecondaryIds(secondaryIds);
  }, []);

  const openDrawer = useCallback((request?: Omit<DrawerRequest, 'token'>) => {
    if (request) setDrawerRequest({ ...request, token: clock() });
    setDrawerInstant(false);
    setDrawerOpen(true);
  }, [clock]);

  /** Escape 等键盘关闭走即时态（0ms）；指针关闭走 240ms 强缓出。 */
  const closeDrawer = useCallback((instant?: boolean) => {
    setDrawerInstant(Boolean(instant));
    setDrawerOpen(false);
  }, []);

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

  useEffect(() => {
    if (!modelOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setModelOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modelOpen]);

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

  const handleSelectMuscle = useCallback((muscleId: MuscleId) => {
    setSelectedMuscle(muscleId);
    openDrawer({ muscleId });
  }, [openDrawer]);

  const handleRecordExercise = useCallback((exerciseId: string) => {
    openDrawer({ exerciseId });
  }, [openDrawer]);

  const handleRepeatSession = useCallback((session: WorkoutSession) => {
    // 再练一次：回到今日画布并展开抽屉预览，动作与强度原样回填、时间自动为当前
    setTab('today');
    openDrawer({ repeat: session.exercises });
  }, [openDrawer]);

  /** 就地补录：按选中日期打开记录面板并显式预填该日（未来日期由调用方拦截）。 */
  const handleBackfillDay = useCallback((day: string) => {
    const at = calendarDefaultPerformedAtMs(day, clock());
    openDrawer({ performedAtMs: at ?? undefined });
  }, [clock, openDrawer]);

  return (
    <div className={`min-h-screen ${drawerOpen ? 'drawer-push' : ''}`} data-instant={drawerInstant}>
      <TopNav
        tab={tab}
        mode={appState.mode}
        onTabChange={setTab}
        onOpenModel={() => setModelOpen(true)}
        onEnterDemo={handleEnterDemo}
        onClearMyData={() => setClearConfirmOpen(true)}
        onOpenRecorder={() => openDrawer()}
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

      <main className="mx-auto max-w-[1400px] px-6 py-5 sm:px-8">
        <div key={tab} className="view-enter">
        {tab === 'today' && (
          <TodayView
            simulation={simulation}
            decision={decision}
            scenario={activeScenario}
            sessionCount={activeSessions.length}
            deltaHours={deltaHours}
            playing={playing}
            selectedMuscle={selectedMuscle}
            previewPrimaryIds={previewPrimaryIds}
            previewSecondaryIds={previewSecondaryIds}
            onSelectMuscle={handleSelectMuscle}
            onRecordMuscle={handleSelectMuscle}
            onRecordExercise={handleRecordExercise}
            onOpenRecorder={() => openDrawer()}
            onScenarioChange={handleScenarioChange}
            onDeltaChange={handleDeltaChange}
            onPlayToggle={handlePlayToggle}
            onBackToNow={handleBackToNow}
          />
        )}
        {tab === 'calendar' && (
          <TrainingCalendar
            sessions={activeSessions}
            realNowMs={realNowMs}
            clock={clock}
            isDemo={appState.mode === 'demo'}
            liveState={appState.live}
            ignored={activeIgnored}
            selectedDay={selectedCalendarDay}
            onSelectedDayChange={setSelectedCalendarDay}
            onToggleIgnored={handleToggleIgnored}
            onDelete={handleDeleteSession}
            onRepeat={handleRepeatSession}
            onBackfillDay={handleBackfillDay}
            onImportBackup={handleImportBackup}
          />
        )}
        </div>
      </main>

      <footer className="mx-auto max-w-[1400px] px-6 pb-6 pt-2 text-[11px] leading-relaxed t3 sm:px-8">
        MyoPulse · 启发式训练恢复推演沙盘｜数据仅保存于本机浏览器｜非医疗诊断或个体生理实测
      </footer>

      {modelOpen && (
        <div ref={modelRef} tabIndex={-1} className="fixed inset-0 z-40 overflow-y-auto bg-ink" role="dialog" aria-modal="true" aria-label="模型与依据">
          <div className="hairline-b sticky top-0 z-10 bg-panel/95 backdrop-blur">
            <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-6 py-3 sm:px-8">
              <h2 className="serif text-[26px] t1">模型与依据</h2>
              <button
                type="button"
                onClick={() => setModelOpen(false)}
                aria-label="关闭模型与依据"
                className="btn-outline ml-auto"
              >
                <X size={14} aria-hidden="true" />
                关闭
              </button>
            </div>
          </div>
          <div className="mx-auto max-w-[1400px] space-y-6 px-6 py-5 sm:px-8">
            <ModelView simulation={simulation} scenario={activeScenario} />
          </div>
        </div>
      )}

      <QuickRecordDrawer
        open={drawerOpen}
        instantClose={drawerInstant}
        onClose={closeDrawer}
        request={drawerRequest}
        nowMs={realNowMs}
        clock={clock}
        isDemo={appState.mode === 'demo'}
        activeSessions={activeSessions}
        activeScenario={activeScenario}
        defaultPerformedAtMs={defaultPerformedAtMs}
        onSave={handleSaveSession}
        onPreviewChange={handlePreviewChange}
      />

      <Toaster />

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
          将删除本机保存的全部训练记录、生活情景与暂不关注列表（仅本应用的存储数据，不影响其他应用）。
          此操作不可撤销，建议先导出 JSON 备份。
        </p>
      </ConfirmDialog>
    </div>
  );
}