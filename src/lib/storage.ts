import { DEFAULT_LIFESTYLE } from '../data/myopulse';
import {
  type MuscleId,
  type MyoPulseBackup,
  type PersistedState,
  type StorageResult,
} from '../types/myopulse';
import { validateBackup, validatePersistedState } from '../engine/validation';

export const STORAGE_KEY_PREFIX = 'myopulse_v23_';

export const STORAGE_KEYS = {
  workoutSessions: `${STORAGE_KEY_PREFIX}workout_sessions`,
  lifestyleScenario: `${STORAGE_KEY_PREFIX}lifestyle_scenario`,
  ignoredCoverageMuscles: `${STORAGE_KEY_PREFIX}ignored_coverage_muscles`,
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const KEY_LIST = [
  STORAGE_KEYS.workoutSessions,
  STORAGE_KEYS.lifestyleScenario,
  STORAGE_KEYS.ignoredCoverageMuscles,
];

export function createDefaultState(): PersistedState {
  return {
    workoutSessions: [],
    lifestyleScenario: { ...DEFAULT_LIFESTYLE },
    ignoredCoverageMuscles: [],
  };
}

export function getBrowserStorage(): StorageLike | null {
  try {
    return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

function readRaw(storage: StorageLike, key: string): string | null {
  return storage.getItem(key);
}

function captureRaw(storage: StorageLike): Record<string, string | null> {
  return Object.fromEntries(KEY_LIST.map((key) => [key, readRaw(storage, key)]));
}

function rollback(storage: StorageLike, previous: Record<string, string | null>, keys: string[]): boolean {
  try {
    for (const key of keys) {
      const value = previous[key];
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
    }
    return true;
  } catch {
    return false;
  }
}

export function loadPersistedState(storage: StorageLike | null, nowMs: number): StorageResult<PersistedState> {
  const fallback = createDefaultState();
  if (!storage) {
    return { ok: false, value: fallback, status: 'unavailable', persisted: false, errors: ['localStorage 不可用'] };
  }

  let raw: Record<string, string | null>;
  try {
    raw = captureRaw(storage);
  } catch {
    return { ok: false, value: fallback, status: 'unavailable', persisted: false, errors: ['读取 localStorage 失败'] };
  }

  if (KEY_LIST.every((key) => raw[key] === null)) {
    return { ok: true, value: fallback, status: 'empty', persisted: true, errors: [] };
  }

  try {
    const state: PersistedState = {
      workoutSessions: raw[STORAGE_KEYS.workoutSessions] === null ? [] : JSON.parse(raw[STORAGE_KEYS.workoutSessions] as string),
      lifestyleScenario: raw[STORAGE_KEYS.lifestyleScenario] === null ? { ...DEFAULT_LIFESTYLE } : JSON.parse(raw[STORAGE_KEYS.lifestyleScenario] as string),
      ignoredCoverageMuscles: raw[STORAGE_KEYS.ignoredCoverageMuscles] === null ? [] : JSON.parse(raw[STORAGE_KEYS.ignoredCoverageMuscles] as string),
    };
    const validation = validatePersistedState(state, nowMs);
    if (!validation.valid) {
      return { ok: false, value: fallback, status: 'corrupt', persisted: false, errors: validation.errors };
    }
    return { ok: true, value: state, status: 'ok', persisted: true, errors: [] };
  } catch {
    return { ok: false, value: fallback, status: 'corrupt', persisted: false, errors: ['持久化数据损坏，已保护原始数据'] };
  }
}

export function savePersistedState(
  state: PersistedState,
  storage: StorageLike | null,
  nowMs: number,
): StorageResult<PersistedState> {
  const validation = validatePersistedState(state, nowMs);
  if (!validation.valid) {
    return { ok: false, value: state, status: 'corrupt', persisted: false, errors: validation.errors };
  }
  if (!storage) {
    return { ok: false, value: state, status: 'unavailable', persisted: false, errors: ['localStorage 不可用，当前修改未保存'] };
  }

  let previous: Record<string, string | null>;
  try {
    previous = captureRaw(storage);
  } catch {
    return { ok: false, value: state, status: 'unavailable', persisted: false, errors: ['读取现有存储失败，当前修改未保存'] };
  }

  const payloads: [string, string][] = [
    [STORAGE_KEYS.workoutSessions, JSON.stringify(state.workoutSessions)],
    [STORAGE_KEYS.lifestyleScenario, JSON.stringify(state.lifestyleScenario)],
    [STORAGE_KEYS.ignoredCoverageMuscles, JSON.stringify(state.ignoredCoverageMuscles)],
  ];
  const written: string[] = [];

  try {
    for (const [key, value] of payloads) {
      storage.setItem(key, value);
      written.push(key);
    }
    return { ok: true, value: state, status: 'ok', persisted: true, errors: [] };
  } catch {
    const restored = rollback(storage, previous, written);
    return {
      ok: false,
      value: state,
      status: restored ? 'write_failed' : 'rollback_failed',
      persisted: false,
      errors: [restored ? '写入失败，已恢复原存储' : '写入失败且回滚失败，请导出备份'],
    };
  }
}

export function clearPersistedState(storage: StorageLike | null): StorageResult<PersistedState> {
  const fallback = createDefaultState();
  if (!storage) {
    return { ok: false, value: fallback, status: 'unavailable', persisted: false, errors: ['localStorage 不可用'] };
  }

  let previous: Record<string, string | null>;
  try {
    previous = captureRaw(storage);
  } catch {
    return { ok: false, value: fallback, status: 'unavailable', persisted: false, errors: ['读取现有存储失败'] };
  }

  const removed: string[] = [];
  try {
    for (const key of KEY_LIST) {
      storage.removeItem(key);
      removed.push(key);
    }
    return { ok: true, value: fallback, status: 'ok', persisted: true, errors: [] };
  } catch {
    const restored = rollback(storage, previous, removed);
    return {
      ok: false,
      value: fallback,
      status: restored ? 'write_failed' : 'rollback_failed',
      persisted: false,
      errors: [restored ? '清除失败，已恢复原存储' : '清除失败且回滚失败'],
    };
  }
}

export function createBackup(state: PersistedState, exportedAt: number): MyoPulseBackup {
  const validation = validatePersistedState(state, exportedAt);
  if (!validation.valid) throw new Error(`无法导出非法状态：${validation.errors.join('；')}`);
  return {
    app: 'MyoPulse',
    schemaVersion: 3,
    exportedAt,
    data: {
      workoutSessions: state.workoutSessions,
      lifestyleScenario: { ...state.lifestyleScenario },
      ignoredCoverageMuscles: [...state.ignoredCoverageMuscles],
    },
  };
}

export function exportBackupJson(state: PersistedState, exportedAt: number): string {
  return JSON.stringify(createBackup(state, exportedAt));
}

export function parseBackupJson(json: string, nowMs: number): StorageResult<MyoPulseBackup | null> {
  try {
    const parsed: unknown = JSON.parse(json);
    const validation = validateBackup(parsed, nowMs);
    if (!validation.valid) {
      return { ok: false, value: null, status: 'corrupt', persisted: false, errors: validation.errors };
    }
    return { ok: true, value: parsed as MyoPulseBackup, status: 'ok', persisted: false, errors: [] };
  } catch {
    return { ok: false, value: null, status: 'corrupt', persisted: false, errors: ['备份 JSON 损坏'] };
  }
}

export function importBackupJson(
  json: string,
  storage: StorageLike | null,
  nowMs: number,
): StorageResult<PersistedState> {
  const parsed = parseBackupJson(json, nowMs);
  if (!parsed.ok || !parsed.value) {
    return { ok: false, value: createDefaultState(), status: parsed.status, persisted: false, errors: parsed.errors };
  }
  const saved = savePersistedState(parsed.value.data, storage, nowMs);
  if (!saved.ok) {
    return { ok: false, value: createDefaultState(), status: saved.status, persisted: false, errors: saved.errors };
  }
  return { ok: true, value: parsed.value.data, status: 'ok', persisted: true, errors: [] };
}

export function setIgnoredCoverageMuscles(
  state: PersistedState,
  ignoredCoverageMuscles: MuscleId[],
): PersistedState {
  return { ...state, ignoredCoverageMuscles: [...ignoredCoverageMuscles] };
}
