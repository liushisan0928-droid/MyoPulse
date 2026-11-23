import type { BodyRegion, MuscleDefinition, MuscleId } from '../types/myopulse';

export const MUSCLES: MuscleDefinition[] = [
  { id: 'chest', name: '胸肌', region: 'chest', category: '大肌群', baseRecoveryHours: 60, view: 'front' },
  { id: 'front_delts', name: '三角肌前束', region: 'shoulders', category: '小肌群', baseRecoveryHours: 42, view: 'front' },
  { id: 'side_delts', name: '三角肌中束', region: 'shoulders', category: '小肌群', baseRecoveryHours: 36, view: 'both' },
  { id: 'rear_delts', name: '三角肌后束', region: 'shoulders', category: '小肌群', baseRecoveryHours: 36, view: 'back' },
  { id: 'lats', name: '背阔肌', region: 'back', category: '大肌群', baseRecoveryHours: 60, view: 'back' },
  { id: 'upper_back', name: '上背', region: 'back', category: '大肌群', baseRecoveryHours: 48, view: 'back' },
  { id: 'lower_back', name: '下背', region: 'back', category: '核心大肌群', baseRecoveryHours: 60, view: 'back' },
  { id: 'biceps', name: '肱二头肌', region: 'arms', category: '小肌群', baseRecoveryHours: 36, view: 'front' },
  { id: 'triceps', name: '肱三头肌', region: 'arms', category: '小肌群', baseRecoveryHours: 42, view: 'back' },
  { id: 'abs', name: '腹肌／核心', region: 'core', category: '小肌群', baseRecoveryHours: 28, view: 'front' },
  { id: 'quads', name: '股四头肌', region: 'legs', category: '大肌群', baseRecoveryHours: 72, view: 'front' },
  { id: 'glutes', name: '臀大肌', region: 'legs', category: '大肌群', baseRecoveryHours: 66, view: 'back' },
  { id: 'hamstrings', name: '腘绳肌', region: 'legs', category: '大肌群', baseRecoveryHours: 66, view: 'back' },
  { id: 'calves', name: '小腿肌群', region: 'legs', category: '小肌群', baseRecoveryHours: 36, view: 'back' },
];

export const MUSCLE_BY_ID = Object.fromEntries(
  MUSCLES.map((muscle) => [muscle.id, muscle]),
) as Record<MuscleId, MuscleDefinition>;

export const BODY_REGIONS: { id: BodyRegion; name: string; muscleIds: MuscleId[] }[] = [
  { id: 'chest', name: '胸', muscleIds: ['chest'] },
  { id: 'shoulders', name: '肩', muscleIds: ['front_delts', 'side_delts', 'rear_delts'] },
  { id: 'back', name: '背', muscleIds: ['lats', 'upper_back', 'lower_back'] },
  { id: 'arms', name: '手臂', muscleIds: ['biceps', 'triceps'] },
  { id: 'core', name: '核心', muscleIds: ['abs'] },
  { id: 'legs', name: '下肢', muscleIds: ['quads', 'glutes', 'hamstrings', 'calves'] },
];

export const MUSCLE_IDS = MUSCLES.map(({ id }) => id);
