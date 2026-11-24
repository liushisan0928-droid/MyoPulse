import { createDemoScenario, type DemoScenarioId } from '../data/scenarios';
import {
  clearPersistedState,
  createDefaultState,
  importBackupJson,
  loadPersistedState,
  savePersistedState,
  type StorageLike,
} from '../lib/storage';
import type {
  LifestyleScenario,
  MuscleId,
  PersistedState,
  StorageStatus,
  WorkoutSession,
} from '../types/myopulse';

export type AppMode = 'live' | 'demo';

export interface DemoState {
  scenarioId: DemoScenarioId;
  demoAnchorMs: number;
  workoutSessions: WorkoutSession[];
  lifestyleScenario: LifestyleScenario;
  ignoredCoverageMuscles: MuscleId[];
}

export interface StorageNotice {
  kind: 'warning' | 'error';
  text: string;
}

export interface AppState {
  mode: AppMode;
  live: PersistedState;
  demo: DemoState | null;
  storageStatus: StorageStatus;
  notice: StorageNotice | null;
}

export const DEMO_SCENARIO_LABELS: Record<DemoScenarioId, string> = {
  scenario_1: '情景一 · 减脂熬夜 + 有氧撞车',
  scenario_2: '情景二 · 隐性协同疲劳陷阱',
  scenario_3: '情景三 · 超量恢复估算窗口',
};

export function createInitialAppState(storage: StorageLike | null, nowMs: number): AppState {
  const loaded = loadPersistedState(storage, nowMs);
  let notice: StorageNotice | null = null;
  if (loaded.status === 'unavailable') {
    notice = { kind: 'warning', text: '非持久化模式：浏览器本地存储不可用，本次修改仅保存在内存中，刷新后会丢失。' };
  } else if (loaded.status === 'corrupt') {
    notice = { kind: 'error', text: '检测到损坏的本地数据，原始数据未被覆盖；本次以空白状态启动，可尝试通过 JSON 导入恢复备份。' };
  }
  return { mode: 'live', live: loaded.value, demo: null, storageStatus: loaded.status, notice };
}

export function selectActiveSessions(state: AppState): WorkoutSession[] {
  return state.mode === 'demo' && state.demo ? state.demo.workoutSessions : state.live.workoutSessions;
}

export function selectActiveScenario(state: AppState): LifestyleScenario {
  return state.mode === 'demo' && state.demo ? state.demo.lifestyleScenario : state.live.lifestyleScenario;
}

export function selectActiveIgnored(state: AppState): MuscleId[] {
  return state.mode === 'demo' && state.demo ? state.demo.ignoredCoverageMuscles : state.live.ignoredCoverageMuscles;
}

function upsertSession(sessions: WorkoutSession[], session: WorkoutSession): WorkoutSession[] {
  const index = sessions.findIndex((item) => item.id === session.id);
  if (index === -1) return [...sessions, session];
  const next = [...sessions];
  next[index] = session;
  return next;
}

function writeFailureNotice(status: StorageStatus, errors: string[]): StorageNotice {
  if (status === 'unavailable') {
    return { kind: 'warning', text: '非持久化模式：当前修改未保存，刷新后会丢失。' };
  }
  return { kind: 'error', text: `当前修改未保存：${errors.join('；')}` };
}

/** live 模式统一写入：成功后才清除提示；失败保留内存数据并明确提示。 */
function persistLive(
  state: AppState,
  nextLive: PersistedState,
  storage: StorageLike | null,
  nowMs: number,
): AppState {
  const saved = savePersistedState(nextLive, storage, nowMs);
  if (saved.ok) {
    return { ...state, live: nextLive, storageStatus: 'ok', notice: null };
  }
  return {
    ...state,
    live: nextLive,
    storageStatus: saved.status,
    notice: writeFailureNotice(saved.status, saved.errors),
  };
}

/** 保存训练：demo 只写内存；live 走存储事务。按 id 覆盖式写入，失败重试不会产生重复记录。 */
export function saveSession(
  state: AppState,
  session: WorkoutSession,
  storage: StorageLike | null,
  nowMs: number,
): AppState {
  if (state.mode === 'demo' && state.demo) {
    return {
      ...state,
      demo: { ...state.demo, workoutSessions: upsertSession(state.demo.workoutSessions, session) },
    };
  }
  return persistLive(
    state,
    { ...state.live, workoutSessions: upsertSession(state.live.workoutSessions, session) },
    storage,
    nowMs,
  );
}

export function deleteSession(
  state: AppState,
  sessionId: string,
  storage: StorageLike | null,
  nowMs: number,
): AppState {
  if (state.mode === 'demo' && state.demo) {
    return {
      ...state,
      demo: { ...state.demo, workoutSessions: state.demo.workoutSessions.filter((item) => item.id !== sessionId) },
    };
  }
  return persistLive(
    state,
    { ...state.live, workoutSessions: state.live.workoutSessions.filter((item) => item.id !== sessionId) },
    storage,
    nowMs,
  );
}

export function updateLifestyleScenario(
  state: AppState,
  scenario: LifestyleScenario,
  storage: StorageLike | null,
  nowMs: number,
): AppState {
  if (state.mode === 'demo' && state.demo) {
    return { ...state, demo: { ...state.demo, lifestyleScenario: { ...scenario } } };
  }
  return persistLive(state, { ...state.live, lifestyleScenario: { ...scenario } }, storage, nowMs);
}

export function toggleIgnoredCoverageMuscle(
  state: AppState,
  muscleId: MuscleId,
  storage: StorageLike | null,
  nowMs: number,
): AppState {
  const toggle = (list: MuscleId[]) =>
    list.includes(muscleId) ? list.filter((item) => item !== muscleId) : [...list, muscleId];
  if (state.mode === 'demo' && state.demo) {
    return { ...state, demo: { ...state.demo, ignoredCoverageMuscles: toggle(state.demo.ignoredCoverageMuscles) } };
  }
  return persistLive(
    state,
    { ...state.live, ignoredCoverageMuscles: toggle(state.live.ignoredCoverageMuscles) },
    storage,
    nowMs,
  );
}

/** 清空我的数据：仅删除 storage.ts 明确列出的 3 个 v2.3 key，绝不触碰其他 key。 */
export function clearMyData(state: AppState, storage: StorageLike | null): AppState {
  const cleared = clearPersistedState(storage);
  if (cleared.ok) {
    return { ...state, live: createDefaultState(), storageStatus: 'ok', notice: null };
  }
  return {
    ...state,
    storageStatus: cleared.status,
    notice: { kind: 'error', text: `清空失败：${cleared.errors.join('；')}` },
  };
}

/** 进入演示：一次性冻结 demoAnchorMs，生成绝对 performedAt；全程不写真实 key。 */
export function enterDemo(state: AppState, scenarioId: DemoScenarioId, demoAnchorMs: number): AppState {
  const scenario = createDemoScenario(scenarioId, demoAnchorMs);
  return {
    ...state,
    mode: 'demo',
    demo: {
      scenarioId,
      demoAnchorMs,
      workoutSessions: scenario.workoutSessions,
      lifestyleScenario: scenario.lifestyleScenario,
      ignoredCoverageMuscles: [],
    },
  };
}

/** 切换演示情景：复用同一冻结锚点，日志不随墙钟平移。 */
export function switchDemoScenario(state: AppState, scenarioId: DemoScenarioId): AppState {
  if (state.mode !== 'demo' || !state.demo) return state;
  return enterDemo(state, scenarioId, state.demo.demoAnchorMs);
}

/** 重置演示：只重置演示内存，锚点与真实数据均不变。 */
export function resetDemo(state: AppState): AppState {
  if (state.mode !== 'demo' || !state.demo) return state;
  return enterDemo(state, state.demo.scenarioId, state.demo.demoAnchorMs);
}

export function exitDemo(state: AppState): AppState {
  if (state.mode !== 'demo') return state;
  return { ...state, mode: 'live', demo: null };
}

/** 导入备份：仅 live 模式；整体替换事务由 storage.importBackupJson 保证，失败自动回滚。 */
export function importBackup(
  state: AppState,
  json: string,
  storage: StorageLike | null,
  nowMs: number,
): AppState {
  if (state.mode !== 'live') {
    return { ...state, notice: { kind: 'error', text: '演示模式禁止导入备份，请先退出演示。' } };
  }
  const imported = importBackupJson(json, storage, nowMs);
  if (imported.ok) {
    return { ...state, live: imported.value, storageStatus: 'ok', notice: null };
  }
  return {
    ...state,
    storageStatus: imported.status,
    notice: { kind: 'error', text: `导入失败，已保持原数据：${imported.errors.join('；')}` },
  };
}

export function dismissNotice(state: AppState): AppState {
  return state.notice === null ? state : { ...state, notice: null };
}