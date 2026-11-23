import { describe, expect, it } from 'vitest';
import { createDemoScenario } from '../data/scenarios';
import { BASE_LIFESTYLE, NOW, session } from '../test/factories';
import type { PersistedState } from '../types/myopulse';
import {
  STORAGE_KEYS,
  clearPersistedState,
  createDefaultState,
  exportBackupJson,
  importBackupJson,
  loadPersistedState,
  parseBackupJson,
  savePersistedState,
  type StorageLike,
} from './storage';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
    removeItem: (key) => { data.delete(key); },
  };
}

function failingStorage(base: StorageLike, failKey: string): StorageLike {
  return {
    getItem: (key) => base.getItem(key),
    removeItem: (key) => base.removeItem(key),
    setItem: (key, value) => {
      if (key === failKey) throw new Error('quota exceeded');
      base.setItem(key, value);
    },
  };
}

function sampleState(): PersistedState {
  return {
    workoutSessions: [session('s1', NOW, [['bench_press', 'high']])],
    lifestyleScenario: { ...BASE_LIFESTYLE },
    ignoredCoverageMuscles: ['chest'],
  };
}

function rawSnapshot(storage: StorageLike & { data: Map<string, string> }) {
  return Object.fromEntries([...storage.data.entries()]);
}

describe('v2.3 存储适配器', () => {
  it('空存储返回默认状态且不写旧 key', () => {
    const storage = memoryStorage({ myopulse_v22_workout_logs: '[old]' });
    const result = loadPersistedState(storage, NOW);
    expect(result.ok).toBe(true);
    expect(result.status).toBe('empty');
    expect(result.value).toEqual(createDefaultState());
    expect(storage.getItem('myopulse_v22_workout_logs')).toBe('[old]');
  });

  it('损坏 JSON 保护原始数据', () => {
    const storage = memoryStorage({ [STORAGE_KEYS.workoutSessions]: '{bad' });
    const before = rawSnapshot(storage);
    const result = loadPersistedState(storage, NOW);
    expect(result.ok).toBe(false);
    expect(result.status).toBe('corrupt');
    expect(rawSnapshot(storage)).toEqual(before);
  });

  it('存储不可用返回状态而不抛错', () => {
    const result = loadPersistedState(null, NOW);
    expect(result.ok).toBe(false);
    expect(result.status).toBe('unavailable');
  });

  it('保存成功后可读取', () => {
    const storage = memoryStorage();
    const state = sampleState();
    expect(savePersistedState(state, storage, NOW).ok).toBe(true);
    const loaded = loadPersistedState(storage, NOW);
    expect(loaded.ok).toBe(true);
    expect(loaded.value).toEqual(state);
  });

  it('写入失败回滚已写入 key', () => {
    const storage = memoryStorage();
    const oldState = sampleState();
    savePersistedState(oldState, storage, NOW);
    const before = rawSnapshot(storage);
    const failing = failingStorage(storage, STORAGE_KEYS.lifestyleScenario);
    const newState: PersistedState = { ...oldState, ignoredCoverageMuscles: [] };
    const result = savePersistedState(newState, failing, NOW);
    expect(result.ok).toBe(false);
    expect(result.status).toBe('write_failed');
    expect(rawSnapshot(storage)).toEqual(before);
  });

  it('清除只处理 v2.3 key，不触碰 v2.2', () => {
    const storage = memoryStorage({ myopulse_v22_workout_logs: '[old]' });
    savePersistedState(sampleState(), storage, NOW);
    const result = clearPersistedState(storage);
    expect(result.ok).toBe(true);
    expect(storage.getItem(STORAGE_KEYS.workoutSessions)).toBeNull();
    expect(storage.getItem('myopulse_v22_workout_logs')).toBe('[old]');
  });
});

describe('JSON 备份与导入事务', () => {
  it('合法导出导入往返一致', () => {
    const state = sampleState();
    const json = exportBackupJson(state, NOW);
    const storage = memoryStorage();
    const result = importBackupJson(json, storage, NOW);
    expect(result.ok).toBe(true);
    expect(loadPersistedState(storage, NOW).value).toEqual(state);
  });

  it('损坏 JSON 不改变存储', () => {
    const storage = memoryStorage();
    savePersistedState(sampleState(), storage, NOW);
    const before = rawSnapshot(storage);
    const result = importBackupJson('{bad', storage, NOW);
    expect(result.ok).toBe(false);
    expect(rawSnapshot(storage)).toEqual(before);
  });

  it('未知版本拒绝', () => {
    const json = exportBackupJson(sampleState(), NOW).replace('"schemaVersion":3', '"schemaVersion":2');
    expect(parseBackupJson(json, NOW).ok).toBe(false);
  });

  it('重复 session ID 拒绝且不改变存储', () => {
    const state = sampleState();
    state.workoutSessions.push({ ...state.workoutSessions[0] });
    const json = JSON.stringify({ app: 'MyoPulse', schemaVersion: 3, exportedAt: NOW, data: state });
    const storage = memoryStorage();
    savePersistedState(sampleState(), storage, NOW);
    const before = rawSnapshot(storage);
    expect(importBackupJson(json, storage, NOW).ok).toBe(false);
    expect(rawSnapshot(storage)).toEqual(before);
  });

  it('非法权重拒绝', () => {
    const state = sampleState();
    state.workoutSessions[0].exercises[0].primaryWeights.chest = 2;
    const json = JSON.stringify({ app: 'MyoPulse', schemaVersion: 3, exportedAt: NOW, data: state });
    expect(parseBackupJson(json, NOW).ok).toBe(false);
  });

  it('未来时间拒绝', () => {
    const state = sampleState();
    state.workoutSessions[0].performedAt = NOW + 1000;
    const json = JSON.stringify({ app: 'MyoPulse', schemaVersion: 3, exportedAt: NOW, data: state });
    expect(parseBackupJson(json, NOW).ok).toBe(false);
  });

  it('非法组合拒绝', () => {
    const state = sampleState();
    state.workoutSessions[0].exercises.push(session('s2', NOW, [['bench_press', 'high']]).exercises[0]);
    state.workoutSessions[0].exercises[0] = { ...state.workoutSessions[0].exercises[0], exerciseId: 'generic_chest', kind: 'generic_template' };
    const json = JSON.stringify({ app: 'MyoPulse', schemaVersion: 3, exportedAt: NOW, data: state });
    expect(parseBackupJson(json, NOW).ok).toBe(false);
  });

  it('导入写入失败回滚原存储', () => {
    const storage = memoryStorage();
    const oldState = sampleState();
    savePersistedState(oldState, storage, NOW);
    const before = rawSnapshot(storage);
    const newState: PersistedState = { ...oldState, ignoredCoverageMuscles: [] };
    const json = exportBackupJson(newState, NOW);
    const failing = failingStorage(storage, STORAGE_KEYS.ignoredCoverageMuscles);
    const result = importBackupJson(json, failing, NOW);
    expect(result.ok).toBe(false);
    expect(rawSnapshot(storage)).toEqual(before);
  });
});

describe('演示隔离', () => {
  it('生成和重放演示不改变真实存储', () => {
    const storage = memoryStorage();
    savePersistedState(sampleState(), storage, NOW);
    const before = rawSnapshot(storage);
    for (const id of ['scenario_1', 'scenario_2', 'scenario_3'] as const) {
      const scenario = createDemoScenario(id, NOW);
      expect(scenario.workoutSessions.length).toBe(2);
    }
    expect(rawSnapshot(storage)).toEqual(before);
  });
});
