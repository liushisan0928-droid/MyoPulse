import { MUSCLE_IDS } from '../data/muscles';
import {
  EPS,
  type ExerciseCategory,
  type ExerciseKind,
  type Intensity,
  type LoggedExercise,
  type MuscleId,
  type MyoPulseBackup,
  type PersistedState,
} from '../types/myopulse';

const VALID_MUSCLE_IDS = new Set<string>(MUSCLE_IDS);
const INTENSITIES: Intensity[] = ['low', 'medium', 'high'];
const CALORIC_PHASES = ['deficit', 'maintenance', 'surplus'];
const PROTEIN_STATUSES = ['low', 'adequate', 'high'];

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && Number.isSafeInteger(value);
}

function validateWeights(weights: unknown, label: string, errors: string[]): weights is Partial<Record<MuscleId, number>> {
  if (!isRecord(weights)) {
    errors.push(`${label} 必须是对象`);
    return false;
  }
  let valid = true;
  for (const [muscleId, weight] of Object.entries(weights)) {
    if (!VALID_MUSCLE_IDS.has(muscleId)) {
      errors.push(`${label} 包含非法肌群 ${muscleId}`);
      valid = false;
    }
    if (typeof weight !== 'number' || !Number.isFinite(weight) || weight < 0 || weight > 1) {
      errors.push(`${label} 包含非法权重 ${muscleId}`);
      valid = false;
    }
  }
  return valid;
}

export function validateSessionComposition(
  exercises: Pick<LoggedExercise, 'exerciseId' | 'kind' | 'category'>[],
): ValidationResult {
  const errors: string[] = [];
  if (exercises.length === 0) errors.push('训练不能为空');

  const seen = new Set<string>();
  for (const exercise of exercises) {
    if (seen.has(exercise.exerciseId)) errors.push(`同一动作重复添加：${exercise.exerciseId}`);
    seen.add(exercise.exerciseId);
  }

  const genericTemplates = exercises.filter((exercise) => exercise.kind === 'generic_template');
  if (genericTemplates.length > 1) errors.push('每次训练最多一个粗估模板');

  if (genericTemplates.length === 1) {
    if (genericTemplates[0].category !== 'strength') errors.push('粗估模板必须为力量类别');
    if (exercises.some((exercise) => exercise.kind === 'exercise' && exercise.category === 'strength')) {
      errors.push('粗估模板不能与具体力量动作混用');
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateLoggedExercise(exercise: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(exercise)) return { valid: false, errors: ['动作快照必须是对象'] };

  if (typeof exercise.exerciseId !== 'string' || exercise.exerciseId.length === 0) errors.push('动作 ID 非法');
  if (exercise.kind !== 'exercise' && exercise.kind !== 'generic_template') errors.push('动作 kind 非法');
  if (exercise.category !== 'strength' && exercise.category !== 'cardio') errors.push('动作 category 非法');
  if (typeof exercise.name !== 'string' || exercise.name.length === 0) errors.push('动作名称快照非法');
  if (!INTENSITIES.includes(exercise.intensity as Intensity)) errors.push('动作强度非法');
  if (typeof exercise.systemicLoad !== 'number' || !Number.isFinite(exercise.systemicLoad) || exercise.systemicLoad < 0) {
    errors.push('系统负荷快照非法');
  }

  const primaryValid = validateWeights(exercise.primaryWeights, 'primaryWeights', errors);
  const secondaryValid = validateWeights(exercise.secondaryWeights, 'secondaryWeights', errors);
  if (primaryValid && secondaryValid) {
    const primary = exercise.primaryWeights as Partial<Record<MuscleId, number>>;
    const secondary = exercise.secondaryWeights as Partial<Record<MuscleId, number>>;
    if (Object.keys(primary).length + Object.keys(secondary).length === 0) errors.push('主练与协同不能同时为空');
    for (const muscleId of Object.keys(primary)) {
      if (muscleId in secondary) errors.push(`主练与协同重复：${muscleId}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateWorkoutSession(session: unknown, nowMs: number): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(session)) return { valid: false, errors: ['session 必须是对象'] };
  if (typeof session.id !== 'string' || session.id.length === 0) errors.push('session ID 非法');
  if (session.schemaVersion !== 3) errors.push('session schemaVersion 必须为 3');
  if (!isFiniteTimestamp(session.performedAt)) errors.push('performedAt 非法');
  if (!isFiniteTimestamp(session.createdAt)) errors.push('createdAt 非法');
  if (isFiniteTimestamp(session.performedAt) && session.performedAt > nowMs) errors.push('训练时间不能晚于当前时间');
  if (isFiniteTimestamp(session.createdAt) && session.createdAt > nowMs) errors.push('创建时间不能晚于当前时间');
  if (session.note !== undefined && typeof session.note !== 'string') errors.push('note 非法');
  if (!Array.isArray(session.exercises)) {
    errors.push('exercises 必须是数组');
  } else {
    for (const exercise of session.exercises) {
      errors.push(...validateLoggedExercise(exercise).errors);
    }
    errors.push(...validateSessionComposition(session.exercises as LoggedExercise[]).errors);
  }
  return { valid: errors.length === 0, errors };
}

export function validateLifestyleScenario(scenario: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(scenario)) return { valid: false, errors: ['生活情景必须是对象'] };
  const sleep = scenario.sleepHours;
  if (typeof sleep !== 'number' || !Number.isFinite(sleep) || sleep < 4 || sleep > 10 || Math.abs(sleep * 2 - Math.round(sleep * 2)) > EPS) {
    errors.push('睡眠必须为 4.0～10.0 且步长 0.5');
  }
  if (!CALORIC_PHASES.includes(scenario.caloricPhase as string)) errors.push('热量情景非法');
  if (!PROTEIN_STATUSES.includes(scenario.proteinStatus as string)) errors.push('蛋白质情景非法');
  return { valid: errors.length === 0, errors };
}

export function validateIgnoredCoverageMuscles(value: unknown): ValidationResult {
  const errors: string[] = [];
  if (!Array.isArray(value)) return { valid: false, errors: ['暂不关注列表必须是数组'] };
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string' || !VALID_MUSCLE_IDS.has(item)) errors.push(`非法暂不关注肌群：${String(item)}`);
    if (typeof item === 'string' && seen.has(item)) errors.push(`暂不关注肌群重复：${item}`);
    if (typeof item === 'string') seen.add(item);
  }
  return { valid: errors.length === 0, errors };
}

export function validatePersistedState(state: unknown, nowMs: number): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(state)) return { valid: false, errors: ['持久化状态必须是对象'] };
  if (!Array.isArray(state.workoutSessions)) {
    errors.push('workoutSessions 必须是数组');
  } else {
    const ids = new Set<string>();
    for (const session of state.workoutSessions) {
      const result = validateWorkoutSession(session, nowMs);
      errors.push(...result.errors);
      if (isRecord(session) && typeof session.id === 'string') {
        if (ids.has(session.id)) errors.push(`session ID 重复：${session.id}`);
        ids.add(session.id);
      }
    }
  }
  errors.push(...validateLifestyleScenario(state.lifestyleScenario).errors);
  errors.push(...validateIgnoredCoverageMuscles(state.ignoredCoverageMuscles).errors);
  return { valid: errors.length === 0, errors };
}

export function validateBackup(backup: unknown, nowMs: number): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(backup)) return { valid: false, errors: ['备份必须是对象'] };
  if (backup.app !== 'MyoPulse') errors.push('备份 app 必须为 MyoPulse');
  if (backup.schemaVersion !== 3) errors.push('不支持的备份版本');
  if (!isFiniteTimestamp(backup.exportedAt)) errors.push('exportedAt 非法');
  if (isFiniteTimestamp(backup.exportedAt) && backup.exportedAt > nowMs) errors.push('导出时间不能晚于当前时间');
  if (!isRecord(backup.data)) {
    errors.push('备份 data 必须是对象');
  } else {
    errors.push(...validatePersistedState(backup.data, nowMs).errors);
  }
  return { valid: errors.length === 0, errors };
}

export function isMyoPulseBackup(value: unknown, nowMs: number): value is MyoPulseBackup {
  return validateBackup(value, nowMs).valid;
}

export function isPersistedState(value: unknown, nowMs: number): value is PersistedState {
  return validatePersistedState(value, nowMs).valid;
}

export type { ExerciseCategory, ExerciseKind };
