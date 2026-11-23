import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronRight,
  Dumbbell,
  Info,
  MousePointer2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import BodyMapSVG from './components/BodyMapSVG';
import { DEFAULT_LIFESTYLE } from './data/myopulse';
import { MUSCLE_BY_ID } from './data/muscles';
import { EXERCISE_BY_ID, snapshotExercise } from './data/exercises';
import { simulateBodyState } from './engine/simulator';
import {
  getBrowserStorage,
  loadPersistedState,
  savePersistedState,
} from './lib/storage';
import type {
  MuscleId,
  MuscleStage,
  WorkoutSession,
} from './types/myopulse';

const STAGE_LABELS: Record<MuscleStage, string> = {
  untrained: '待激活',
  fatigued: '高疲劳区',
  recovering: '修复中',
  golden: '估算恢复窗口',
  detraining: '刺激间隔较长',
};

const LINKED_MUSCLES = ['chest', 'front_delts', 'triceps'] as const;
const LINKED_WEIGHTS: Record<(typeof LINKED_MUSCLES)[number], string> = {
  chest: '主练 · 1.00',
  front_delts: '协同 · 0.55',
  triceps: '协同 · 0.60',
};

function createLogId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `workout_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export default function App() {
  const [initialState] = useState(() => loadPersistedState(getBrowserStorage(), Date.now()).value);
  const [workoutSessions, setWorkoutSessions] = useState<WorkoutSession[]>(initialState.workoutSessions);
  const [lifestyleScenario, setLifestyleScenario] = useState(initialState.lifestyleScenario);
  const [ignoredCoverageMuscles, setIgnoredCoverageMuscles] = useState<MuscleId[]>(initialState.ignoredCoverageMuscles);
  const [nowMs, setNowMs] = useState(Date.now);
  const [selectedId, setSelectedId] = useState<MuscleId>('chest');

  useEffect(() => {
    savePersistedState(
      { workoutSessions, lifestyleScenario, ignoredCoverageMuscles },
      getBrowserStorage(),
      Date.now(),
    );
  }, [workoutSessions, lifestyleScenario, ignoredCoverageMuscles]);

  const simulation = useMemo(
    () => simulateBodyState(workoutSessions, lifestyleScenario, nowMs, 0),
    [workoutSessions, lifestyleScenario, nowMs],
  );

  const selectedResult = simulation.muscles[selectedId];
  const selectedMuscle = MUSCLE_BY_ID[selectedId];
  const latestSession = workoutSessions.at(-1);

  const recordPushChest = () => {
    const completedAt = Date.now();
    const session: WorkoutSession = {
      id: createLogId(),
      performedAt: completedAt,
      createdAt: completedAt,
      exercises: [snapshotExercise(EXERCISE_BY_ID.bench_press, 'high')],
      note: '推胸训练',
      schemaVersion: 3,
    };
    setNowMs(completedAt);
    setWorkoutSessions((current) => [...current, session]);
    setSelectedId('chest');
  };

  const reset = () => {
    setWorkoutSessions([]);
    setLifestyleScenario(DEFAULT_LIFESTYLE);
    setIgnoredCoverageMuscles([]);
    setNowMs(Date.now());
    setSelectedId('chest');
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-line/80 bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <Activity size={22} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">MyoPulse</h1>
                <span className="rounded-full border border-slate-700 bg-slate-800/60 px-2 py-0.5 text-[9px] font-medium tracking-wider text-slate-400">
                  ALPHA
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">肌肉恢复与训练决策沙盘</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-panel/70 px-3 py-2">
            <ShieldCheck size={17} className="shrink-0 text-emerald-400" />
            <div>
              <p className="text-xs font-medium text-slate-200">阶段 2 · 最小骨架验收</p>
              <p className="text-[10px] text-slate-500">仅开放推胸主/协同肌联动</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 lg:py-7">
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-sky-400/15 bg-sky-400/[0.055] px-4 py-3 text-xs leading-relaxed text-slate-400">
          <Info size={16} className="mt-0.5 shrink-0 text-sky-400" />
          <p>
            当前版本只验证<strong className="mx-1 font-medium text-slate-200">训练日志 → 纯函数重放 → 人体图变色</strong>。
            72 小时推演、生活参数和智能处方将在下一阶段接入。
          </p>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[280px_minmax(0,1fr)_270px]">
          <aside className="space-y-5">
            <section className="panel p-5">
              <p className="eyebrow">Quick workout</p>
              <h2 className="mt-2 text-base font-semibold text-white">记录一次训练</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">固定高强度，用于核对主练与协同肌权重。</p>

              <button
                type="button"
                onClick={recordPushChest}
                className="mt-5 flex w-full items-center justify-between rounded-xl bg-emerald-400 px-4 py-3.5 text-left text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 active:translate-y-px"
              >
                <span className="flex items-center gap-2.5">
                  <Dumbbell size={18} />
                  记录推胸 · 高强度
                </span>
                <ChevronRight size={17} />
              </button>

              <div className="mt-4 space-y-2 rounded-xl border border-line bg-ink/45 p-3 text-[11px]">
                <div className="flex justify-between text-slate-400"><span>胸肌</span><span className="font-mono text-slate-200">100</span></div>
                <div className="flex justify-between text-slate-400"><span>肩前束</span><span className="font-mono text-slate-200">55</span></div>
                <div className="flex justify-between text-slate-400"><span>三头肌</span><span className="font-mono text-slate-200">60</span></div>
              </div>

              <button
                type="button"
                onClick={reset}
                disabled={workoutSessions.length === 0}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-line px-3 py-2.5 text-xs text-slate-400 transition hover:border-slate-600 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCcw size={14} />
                清空本次验收
              </button>
            </section>

            <section className="panel p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-200">训练日志</h2>
                <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-[10px] text-slate-400">{workoutSessions.length}</span>
              </div>
              <div className="mt-4" aria-live="polite">
                {latestSession ? (
                  <div className="border-l-2 border-emerald-400/60 pl-3">
                    <p className="text-xs font-medium text-slate-200">{latestSession.note ?? latestSession.exercises[0]?.name} · 高强度</p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {new Date(latestSession.performedAt).toLocaleString('zh-CN', {
                        month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                    <p className="mt-2 text-[10px] leading-relaxed text-emerald-300/70">日志已写入，三处肌群完成联动</p>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-600">暂无记录。点击上方按钮开始最小验收。</p>
                )}
              </div>
            </section>
          </aside>

          <section className="panel relative overflow-hidden p-4 sm:p-6">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Body recovery map</p>
                  <h2 className="mt-2 text-base font-semibold text-white">全身肌群状态</h2>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-2.5 py-1 text-[8px] font-medium tracking-[0.16em] text-emerald-300/70">
                  <i className="h-1 w-1 rounded-full bg-emerald-300" />LIVE
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5" aria-label="肌肉五态图例">
                <span className="flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/60 px-2.5 py-1 text-[9px] text-slate-400"><i className="h-1.5 w-1.5 rounded-full bg-[#527D78]" />待激活</span>
                <span className="flex items-center gap-1.5 rounded-full border border-red-400/10 bg-red-400/[0.045] px-2.5 py-1 text-[9px] text-slate-400"><i className="h-1.5 w-1.5 rounded-full bg-red-500" />疲劳红</span>
                <span className="flex items-center gap-1.5 rounded-full border border-amber-400/10 bg-amber-400/[0.045] px-2.5 py-1 text-[9px] text-slate-400"><i className="h-1.5 w-1.5 rounded-full bg-amber-500" />修复黄</span>
                <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/10 bg-emerald-400/[0.045] px-2.5 py-1 text-[9px] text-slate-400"><i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />黄金窗口绿</span>
                <span className="flex items-center gap-1.5 rounded-full border border-slate-600/20 bg-slate-600/[0.06] px-2.5 py-1 text-[9px] text-slate-400"><i className="h-1.5 w-1.5 rounded-full bg-slate-500" />消退灰蓝</span>
              </div>
            </div>

            <div className="mx-auto mt-4 max-w-[620px] rounded-2xl border border-line/60 bg-ink/25 px-2 py-3 sm:px-4">
              <BodyMapSVG results={simulation.muscles} selectedId={selectedId} onSelect={setSelectedId} />
            </div>

            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-line bg-ink/45 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <MousePointer2 size={16} className="mt-0.5 shrink-0 text-slate-500" />
                <div>
                  <p className="text-xs text-slate-500">当前选中</p>
                  <p className="mt-1 text-sm font-medium text-slate-200">{selectedMuscle.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-5">
                <div>
                  <p className="text-[10px] text-slate-600">展示疲劳</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-100">{selectedResult.displayFatigue}<span className="text-xs text-slate-500">%</span></p>
                </div>
                <div className="h-8 w-px bg-line" />
                <div>
                  <p className="text-[10px] text-slate-600">模型状态</p>
                  <p className="mt-1 text-xs text-slate-300">{STAGE_LABELS[selectedResult.stage]}</p>
                </div>
              </div>
            </div>
          </section>

          <aside className="space-y-5">
            <section className="panel p-5">
              <p className="eyebrow">Linkage check</p>
              <h2 className="mt-2 text-base font-semibold text-white">推胸联动状态</h2>
              <p className="mt-1 text-xs text-slate-500">三张卡片与 SVG 使用同一推演结果。</p>
              <div className="mt-4 space-y-2.5">
                {LINKED_MUSCLES.map((id) => {
                  const result = simulation.muscles[id];
                  const active = result.rawFatigue > 0;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`result-${id}`}
                      onClick={() => setSelectedId(id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${selectedId === id ? 'border-slate-500 bg-slate-800/60' : 'border-line bg-ink/35 hover:border-slate-700'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-300">{MUSCLE_BY_ID[id].name}</span>
                        <span className={`font-mono text-lg font-semibold ${active ? 'text-red-400' : 'text-emerald-300/70'}`}>
                          {result.displayFatigue}<span className="text-[10px] font-normal text-slate-600">%</span>
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[10px]">
                        <span className="text-slate-600">{LINKED_WEIGHTS[id]}</span>
                        <span className={active ? 'text-red-400/70' : 'text-slate-600'}>{STAGE_LABELS[result.stage]}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="panel p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">Systemic readiness</p>
                  <h2 className="mt-2 text-sm font-semibold text-slate-200">系统训练准备度</h2>
                </div>
                <span className="font-mono text-2xl font-semibold text-emerald-300">{simulation.readinessScore}</span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-emerald-400 transition-[width] duration-300" style={{ width: `${simulation.readinessScore}%` }} />
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-slate-600">启发式评分，仅用于演示模型联动，不代表真实生理测量。</p>
            </section>
          </aside>
        </div>
      </main>

      <footer className="mx-auto flex max-w-[1500px] items-center justify-between px-4 pb-6 pt-1 text-[10px] text-slate-700 sm:px-6">
        <span>MYOPULSE / MODEL v2.3.1</span>
        <span>LOCAL-FIRST · NO API</span>
      </footer>
    </div>
  );
}
