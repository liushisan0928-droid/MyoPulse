import type {
  Intensity,
  LegacyMuscleDefinition,
  LegacyMuscleId,
  LifestyleScenario,
  WorkoutTemplate,
} from '../types/myopulse';

export const MUSCLES: LegacyMuscleDefinition[] = [
  { id: 'chest', name: '胸肌', category: '大肌群', baseRecoveryHours: 60, view: 'front' },
  { id: 'front_delts', name: '三角肌前/中束', category: '小肌群', baseRecoveryHours: 42, view: 'front' },
  { id: 'biceps', name: '肱二头肌', category: '小肌群', baseRecoveryHours: 36, view: 'front' },
  { id: 'abs', name: '腹肌 / 核心', category: '小肌群', baseRecoveryHours: 28, view: 'front' },
  { id: 'quads', name: '股四头肌', category: '大肌群', baseRecoveryHours: 72, view: 'front' },
  { id: 'lats', name: '背阔肌 / 上背', category: '大肌群', baseRecoveryHours: 60, view: 'back' },
  { id: 'lower_back', name: '下背 / 竖脊肌', category: '核心大肌群', baseRecoveryHours: 60, view: 'back' },
  { id: 'rear_delts', name: '三角肌后束', category: '小肌群', baseRecoveryHours: 36, view: 'back' },
  { id: 'triceps', name: '肱三头肌', category: '小肌群', baseRecoveryHours: 42, view: 'back' },
  { id: 'glutes', name: '臀大肌', category: '大肌群', baseRecoveryHours: 66, view: 'back' },
  { id: 'hamstrings', name: '腘绳肌', category: '大肌群', baseRecoveryHours: 66, view: 'back' },
  { id: 'calves', name: '小腿肌群', category: '小肌群', baseRecoveryHours: 36, view: 'back' },
];

export const MUSCLE_BY_ID = Object.fromEntries(
  MUSCLES.map((muscle) => [muscle.id, muscle]),
) as Record<LegacyMuscleId, LegacyMuscleDefinition>;

export const DEFAULT_LIFESTYLE: LifestyleScenario = {
  sleepHours: 7.5,
  caloricPhase: 'maintenance',
  proteinStatus: 'adequate',
};

export const INTENSITY_MULTIPLIER: Record<Intensity, number> = {
  low: 0.6,
  medium: 0.85,
  high: 1,
};

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    templateId: 'push_chest',
    name: '推胸训练',
    category: 'strength',
    muscleWeights: { chest: 1, front_delts: 0.55, triceps: 0.6 },
    systemicLoad: 30,
  },
  {
    templateId: 'pull_back',
    name: '练背训练',
    category: 'strength',
    muscleWeights: { lats: 1, biceps: 0.6, rear_delts: 0.5, lower_back: 0.4 },
    systemicLoad: 35,
  },
  {
    templateId: 'shoulders',
    name: '肩部专项',
    category: 'strength',
    muscleWeights: { front_delts: 1, rear_delts: 0.75, triceps: 0.4 },
    systemicLoad: 22,
  },
  {
    templateId: 'legs_squat',
    name: '下肢深蹲日',
    category: 'strength',
    muscleWeights: { quads: 1, glutes: 0.85, hamstrings: 0.7, lower_back: 0.5, calves: 0.35 },
    systemicLoad: 48,
  },
  {
    templateId: 'deadlift_post',
    name: '硬拉 / 后链日',
    category: 'strength',
    muscleWeights: { hamstrings: 0.9, glutes: 0.9, lower_back: 0.95, lats: 0.45 },
    systemicLoad: 50,
  },
  {
    templateId: 'arms_super',
    name: '手臂专项',
    category: 'strength',
    muscleWeights: { biceps: 0.95, triceps: 0.95 },
    systemicLoad: 15,
  },
  {
    templateId: 'core_abs',
    name: '核心腹肌训练',
    category: 'strength',
    muscleWeights: { abs: 0.95 },
    systemicLoad: 10,
  },
  {
    templateId: 'cardio_stairs',
    name: '爬楼机 / 爬坡',
    category: 'cardio',
    muscleWeights: { calves: 0.65, quads: 0.45, glutes: 0.4, hamstrings: 0.25 },
    systemicLoad: 18,
  },
  {
    templateId: 'cardio_run',
    name: '户外跑步',
    category: 'cardio',
    muscleWeights: { calves: 0.75, hamstrings: 0.4, quads: 0.35, glutes: 0.25 },
    systemicLoad: 20,
  },
  {
    templateId: 'cardio_walk',
    name: '低强度慢走 / 划船机',
    category: 'cardio',
    muscleWeights: { calves: 0.2, quads: 0.15 },
    systemicLoad: 5,
  },
];

export const PUSH_CHEST_TEMPLATE = WORKOUT_TEMPLATES[0];
