import { describe, expect, it } from 'vitest';
import { createDemoScenario } from '../data/scenarios';
import { STORAGE_KEYS, exportBackupJson, type StorageLike } from '../lib/storage';
import { BASE_LIFESTYLE, NOW, session } from '../test/factories';
import type { PersistedState } from '../types/myopulse';
import {
  clearMyData,
  createInitialAppState,
  deleteSession,
  enterDemo,
  exitDemo,
  importBackup,
  resetDemo,
  saveSession,
  selectActiveScenario,
  selectActiveSessions,
  switchDemoScenario,
  toggleIgnoredCoverageMuscle,
  updateLifestyleScenario,
} from './appState';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
    removeItem: (key) => { data.delete(key); },
  };
}

function failingStorage(base: StorageLike): StorageLike {
  return {
    getItem: (key) => base.getItem(key),
    removeItem: (key) => base.removeItem(key),
    setItem: () => { throw new Error('quota exceeded'); },
  };
}

function rawSnapshot(storage: StorageLike & { data: Map<string, string> }) {
  return Object.fromEntries([...storage.data.entries()]);
}

function seededState(): PersistedState {
  return {
    workoutSessions: [session('s1', NOW - 3_600_000, [['bench_press', 'high']])],
    lifestyleScenario: { ...BASE_LIFESTYLE },
    ignoredCoverageMuscles: ['chest'],
  };
}

function seededStorage() {
  const state = seededState();
  return memoryStorage({
    [STORAGE_KEYS.workoutSessions]: JSON.stringify(state.workoutSessions),
    [STORAGE_KEYS.lifestyleScenario]: JSON.stringify(state.lifestyleScenario),
    [STORAGE_KEYS.ignoredCoverageMuscles]: JSON.stringify(state.ignoredCoverageMuscles),
    myopulse_v22_workout_logs: '[legacy-untouched]',
    unrelated_app_key: 'keep-me',
  });
}

describe('演示隔离（补丁第 4 节）', () => {
  it('进入演示、切换三个情景、重置与退出后真实 key 原始字符串不变', () => {
    const storage = seededStorage();
    const before = rawSnapshot(storage);
    let state = createInitialAppState(storage, NOW);

    state = enterDemo(state, 'scenario_1', NOW);
    state = switchDemoScenario(state, 'scenario_2');
    state = switchDemoScenario(state, 'scenario_3');
    state = resetDemo(state);
    state = exitDemo(state);

    expect(rawSnapshot(storage)).toEqual(before);
    expect(state.mode).toBe('live');
    expect(state.demo).toBeNull();
    expect(state.live).toEqual(seededState());
  });

  it('演示中保存训练、调情景、暂不关注、删除均不写真实 key', () => {
    const storage = seededStorage();
    const before = rawSnapshot(storage);
    let state = enterDemo(createInitialAppState(storage, NOW), 'scenario_1', NOW);

    state = saveSession(state, session('demo_new', NOW, [['squat', 'high']]), storage, NOW);
    state = updateLifestyleScenario(state, { sleepHours: 9, caloricPhase: 'surplus', proteinStatus: 'high' }, storage, NOW);
    state = toggleIgnoredCoverageMuscle(state, 'quads', storage, NOW);
    state = deleteSession(state, 'scenario_1_0', storage, NOW);

    expect(rawSnapshot(storage)).toEqual(before);
    expect(selectActiveSessions(state).some((item) => item.id === 'demo_new')).toBe(true);
    expect(selectActiveScenario(state).sleepHours).toBe(9);
    expect(state.live).toEqual(seededState());
  });

  it('演示锚点冻结：切换情景与重置复用同一 demoAnchorMs，performedAt 不随墙钟平移', () => {
    const storage = memoryStorage();
    const state = createInitialAppState(storage, NOW);
    const entered = enterDemo(state, 'scenario_1', NOW);
    const switched = switchDemoScenario(entered, 'scenario_2');
    const reset = resetDemo(switched);

    expect(entered.demo?.demoAnchorMs).toBe(NOW);
    expect(switched.demo?.demoAnchorMs).toBe(NOW);
    expect(reset.demo?.demoAnchorMs).toBe(NOW);
    expect(switched.demo?.workoutSessions).toEqual(createDemoScenario('scenario_2', NOW).workoutSessions);
    expect(reset.demo?.workoutSessions).toEqual(createDemoScenario('scenario_2', NOW).workoutSessions);
  });

  it('演示模式禁止导入备份且不触碰存储', () => {
    const storage = seededStorage();
    const before = rawSnapshot(storage);
    const live = createInitialAppState(storage, NOW);
    const json = exportBackupJson(live.live, NOW);
    const demo = enterDemo(live, 'scenario_1', NOW);
    const next = importBackup(demo, json, storage, NOW);
    expect(next.notice?.text).toContain('演示模式禁止导入');
    expect(rawSnapshot(storage)).toEqual(before);
  });
});

describe('live 存储反馈（补丁第 7 节）', () => {
  it('保存成功持久化并清除提示；刷新语义下重读一致', () => {
    const storage = seededStorage();
    let state = createInitialAppState(storage, NOW);
    state = saveSession(state, session('s2', NOW, [['squat', 'medium']]), storage, NOW);
    expect(state.storageStatus).toBe('ok');
    expect(state.notice).toBeNull();
    const reloaded = createInitialAppState(storage, NOW);
    expect(reloaded.live.workoutSessions.map((item) => item.id)).toEqual(['s1', 's2']);
  });

  it('写入失败保留内存数据并提示“当前修改未保存”，同 ID 重试不产生重复记录', () => {
    const base = seededStorage();
    const storage = failingStorage(base);
    const before = rawSnapshot(base);
    let state = createInitialAppState(storage, NOW);
    const draft = session('s2', NOW, [['squat', 'medium']]);

    state = saveSession(state, draft, storage, NOW);
    expect(state.notice?.text).toContain('当前修改未保存');
    expect(state.live.workoutSessions).toHaveLength(2);
    expect(rawSnapshot(base)).toEqual(before);

    state = saveSession(state, draft, storage, NOW);
    expect(state.live.workoutSessions).toHaveLength(2);

    state = saveSession(state, draft, base, NOW);
    expect(state.notice).toBeNull();
    expect(state.live.workoutSessions).toHaveLength(2);
    expect(createInitialAppState(base, NOW).live.workoutSessions).toHaveLength(2);
  });

  it('存储不可用时以非持久化模式启动并明确标记', () => {
    const state = createInitialAppState(null, NOW);
    expect(state.storageStatus).toBe('unavailable');
    expect(state.notice?.text).toContain('非持久化模式');
    const next = saveSession(state, session('s1', NOW, [['bench_press', 'high']]), null, NOW);
    expect(next.live.workoutSessions).toHaveLength(1);
    expect(next.notice?.text).toContain('当前修改未保存');
  });

  it('损坏数据启动不覆盖原始 key', () => {
    const storage = seededStorage();
    storage.setItem(STORAGE_KEYS.workoutSessions, '{broken');
    const before = rawSnapshot(storage);
    const state = createInitialAppState(storage, NOW);
    expect(state.storageStatus).toBe('corrupt');
    expect(state.notice?.text).toContain('损坏');
    expect(state.live.workoutSessions).toEqual([]);
    expect(rawSnapshot(storage)).toEqual(before);
  });

  it('清空我的数据只删除 3 个 v2.3 key，其他 key 原样保留', () => {
    const storage = seededStorage();
    let state = createInitialAppState(storage, NOW);
    state = clearMyData(state, storage);
    expect(state.live.workoutSessions).toEqual([]);
    expect(storage.getItem(STORAGE_KEYS.workoutSessions)).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.lifestyleScenario)).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.ignoredCoverageMuscles)).toBeNull();
    expect(storage.getItem('myopulse_v22_workout_logs')).toBe('[legacy-untouched]');
    expect(storage.getItem('unrelated_app_key')).toBe('keep-me');
  });

  it('删除训练后全量重放数据源同步回退', () => {
    const storage = seededStorage();
    let state = createInitialAppState(storage, NOW);
    state = deleteSession(state, 's1', storage, NOW);
    expect(state.live.workoutSessions).toEqual([]);
    expect(createInitialAppState(storage, NOW).live.workoutSessions).toEqual([]);
  });
});

describe('导入事务（补丁第 5 节）', () => {
  it('合法备份整体替换三类状态', () => {
    const storage = seededStorage();
    const state = createInitialAppState(storage, NOW);
    const incoming: PersistedState = {
      workoutSessions: [session('imported', NOW - 7_200_000, [['deadlift', 'high']])],
      lifestyleScenario: { sleepHours: 8.5, caloricPhase: 'surplus', proteinStatus: 'high' },
      ignoredCoverageMuscles: ['calves'],
    };
    const next = importBackup(state, exportBackupJson(incoming, NOW), storage, NOW);
    expect(next.notice).toBeNull();
    expect(next.live).toEqual(incoming);
    expect(createInitialAppState(storage, NOW).live).toEqual(incoming);
  });

  it('非法备份不改变内存与存储原值', () => {
    const storage = seededStorage();
    const before = rawSnapshot(storage);
    const state = createInitialAppState(storage, NOW);
    const next = importBackup(state, '{"app":"MyoPulse","schemaVersion":2}', storage, NOW);
    expect(next.notice?.text).toContain('导入失败');
    expect(next.live).toEqual(state.live);
    expect(rawSnapshot(storage)).toEqual(before);
  });
});