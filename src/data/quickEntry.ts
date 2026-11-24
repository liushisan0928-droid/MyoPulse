import { EXERCISE_BY_ID, EXERCISES } from './exercises';
import { BODY_REGIONS } from './muscles';
import type { BodyRegion, ExerciseDefinition, MuscleId, WorkoutSession } from '../types/myopulse';

/** 一键分化组合胶囊（UI-UX-SPEC v2.3.2 §2.3）。 */
export interface SplitCombo {
  id: string;
  label: string;
  exerciseIds: string[];
}

export const SPLIT_COMBOS: SplitCombo[] = [
  { id: 'push_chest', label: '推胸组合', exerciseIds: ['bench_press', 'incline_bench_press', 'chest_fly'] },
  { id: 'pull_back', label: '练背组合', exerciseIds: ['pull_up', 'lat_pulldown', 'seated_row'] },
  { id: 'shoulders', label: '练肩组合', exerciseIds: ['overhead_press', 'lateral_raise', 'reverse_fly'] },
  { id: 'legs', label: '练腿组合', exerciseIds: ['squat', 'leg_press', 'leg_curl'] },
  { id: 'core_stairs', label: '核心+爬楼', exerciseIds: ['crunch', 'cardio_stairs'] },
  { id: 'stairs', label: '爬楼 30min+', exerciseIds: ['cardio_stairs'] },
];

/** “常用”标签内置 12 个经典动作（§2.3）。 */
export const CLASSIC_EXERCISE_IDS: string[] = [
  'bench_press', 'incline_bench_press', 'chest_fly', 'pull_up', 'lat_pulldown', 'seated_row',
  'chest_supported_row', 'overhead_press', 'lateral_raise', 'squat', 'seated_back_extension_machine', 'cardio_stairs',
];

export type QuickRegionTag = 'common' | 'all' | BodyRegion | 'cardio' | 'generic';

export const QUICK_REGION_TAGS: { id: QuickRegionTag; label: string }[] = [
  { id: 'common', label: '常用' },
  { id: 'all', label: '全部' },
  { id: 'chest', label: '胸' },
  { id: 'shoulders', label: '肩' },
  { id: 'back', label: '背' },
  { id: 'legs', label: '下肢' },
  { id: 'arms', label: '手臂' },
  { id: 'core', label: '核心' },
  { id: 'cardio', label: '有氧' },
  { id: 'generic', label: '粗估模板' },
];

export function exerciseMatchesQuickTag(exercise: ExerciseDefinition, tag: QuickRegionTag): boolean {
  if (tag === 'all' || tag === 'common') return true;
  if (tag === 'cardio') return exercise.category === 'cardio';
  if (tag === 'generic') return exercise.kind === 'generic_template';
  const muscleIds = new Set([...Object.keys(exercise.primaryWeights), ...Object.keys(exercise.secondaryWeights)]);
  return BODY_REGIONS.find((region) => region.id === tag)?.muscleIds.some((id) => muscleIds.has(id)) ?? false;
}

export function exerciseMatchesSearch(exercise: ExerciseDefinition, keyword: string): boolean {
  const text = keyword.trim().toLowerCase();
  if (!text) return true;
  return (
    exercise.name.toLowerCase().includes(text)
    || exercise.aliases.some((alias) => alias.toLowerCase().includes(text))
  );
}

/** “常用”列表：历史高频动作优先，其后补齐内置经典动作（去重，保持顺序）。 */
export function buildCommonExercises(sessions: WorkoutSession[], limit = 18): ExerciseDefinition[] {
  const frequency = new Map<string, number>();
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      frequency.set(exercise.exerciseId, (frequency.get(exercise.exerciseId) ?? 0) + 1);
    }
  }
  const frequent = [...frequency.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id)
    .filter((id) => EXERCISE_BY_ID[id]);
  const ordered = [...new Set([...frequent, ...CLASSIC_EXERCISE_IDS])];
  return ordered.slice(0, limit).map((id) => EXERCISE_BY_ID[id]);
}

/** 胶囊一键组合：并入当前已选（跳过已存在动作），调用方负责统一组合校验。 */
export function mergeComboIds(currentIds: string[], combo: SplitCombo): string[] {
  return [...new Set([...currentIds, ...combo.exerciseIds])];
}

/** 本次已选动作的主练/协同预览肌群（用于人体图实时高亮）。 */
export function previewMuscles(exercises: { primaryWeights: Partial<Record<MuscleId, number>>; secondaryWeights: Partial<Record<MuscleId, number>> }[]): {
  primaryIds: MuscleId[];
  secondaryIds: MuscleId[];
} {
  const primary = new Set<MuscleId>();
  const secondary = new Set<MuscleId>();
  for (const exercise of exercises) {
    for (const [id, weight] of Object.entries(exercise.primaryWeights)) {
      if (weight > 0) primary.add(id as MuscleId);
    }
    for (const [id, weight] of Object.entries(exercise.secondaryWeights)) {
      if (weight > 0) secondary.add(id as MuscleId);
    }
  }
  for (const id of primary) secondary.delete(id);
  return { primaryIds: [...primary], secondaryIds: [...secondary] };
}

export const QUICK_LIBRARY_SIZE = EXERCISES.length;