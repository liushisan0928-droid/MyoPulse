import { describe, expect, it } from 'vitest';
import { EXERCISE_BY_ID, snapshotExercise } from './exercises';
import {
  buildCommonExercises,
  CLASSIC_EXERCISE_IDS,
  exerciseMatchesQuickTag,
  exerciseMatchesSearch,
  mergeComboIds,
  previewMuscles,
  SPLIT_COMBOS,
} from './quickEntry';
import { validateSessionComposition } from '../engine/validation';
import { NOW, session } from '../test/factories';

describe('快捷记录抽屉数据（v2.3.2 §2.3）', () => {
  it('6 个分化胶囊组合均通过唯一组合校验', () => {
    expect(SPLIT_COMBOS.map((combo) => combo.id)).toEqual([
      'push_chest', 'pull_back', 'shoulders', 'legs', 'core_stairs', 'stairs',
    ]);
    for (const combo of SPLIT_COMBOS) {
      const exercises = combo.exerciseIds.map((id) => EXERCISE_BY_ID[id]);
      expect(exercises.every(Boolean), combo.id).toBe(true);
      expect(validateSessionComposition(exercises).valid, combo.id).toBe(true);
    }
  });

  it('胶囊并入当前已选时去重且保留已有动作', () => {
    const merged = mergeComboIds(['bench_press', 'cardio_stairs'], SPLIT_COMBOS[0]);
    expect(merged).toEqual(['bench_press', 'cardio_stairs', 'incline_bench_press', 'chest_fly']);
  });

  it('胶囊与粗估模板冲突时组合校验拒绝', () => {
    const current = [snapshotExercise(EXERCISE_BY_ID.generic_chest, 'medium')];
    const merged = mergeComboIds(current.map((item) => item.exerciseId), SPLIT_COMBOS[0])
      .map((id) => current.find((item) => item.exerciseId === id) ?? snapshotExercise(EXERCISE_BY_ID[id], 'medium'));
    const check = validateSessionComposition(merged);
    expect(check.valid).toBe(false);
    expect(check.errors[0]).toContain('粗估模板不能与具体力量动作混用');
  });

  it('常用列表：历史高频优先，其后补齐 12 个经典动作且去重', () => {
    const sessions = [
      session('s1', NOW - 3_600_000, [['squat', 'high']]),
      session('s2', NOW - 7_200_000, [['squat', 'medium']]),
      session('s3', NOW - 10_800_000, [['hack_squat', 'medium']]),
    ];
    const common = buildCommonExercises(sessions);
    const ids = common.map((item) => item.exerciseId);
    expect(ids[0]).toBe('squat');
    expect(ids[1]).toBe('hack_squat');
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of CLASSIC_EXERCISE_IDS) expect(ids).toContain(id);
    expect(CLASSIC_EXERCISE_IDS.length).toBe(12);
  });

  it('部位标签与搜索匹配：有氧/粗估/肌群区域/别名', () => {
    expect(exerciseMatchesQuickTag(EXERCISE_BY_ID.cardio_rowing, 'cardio')).toBe(true);
    expect(exerciseMatchesQuickTag(EXERCISE_BY_ID.generic_arms, 'generic')).toBe(true);
    expect(exerciseMatchesQuickTag(EXERCISE_BY_ID.hack_squat, 'legs')).toBe(true);
    expect(exerciseMatchesQuickTag(EXERCISE_BY_ID.hack_squat, 'chest')).toBe(false);
    expect(exerciseMatchesSearch(EXERCISE_BY_ID.romanian_deadlift, 'rdl')).toBe(true);
    expect(exerciseMatchesSearch(EXERCISE_BY_ID.chest_supported_row, '悍马机划船')).toBe(true);
    expect(exerciseMatchesSearch(EXERCISE_BY_ID.squat, '哈克')).toBe(false);
  });

  it('预览肌群：主练/协同互斥汇总', () => {
    const { primaryIds, secondaryIds } = previewMuscles([
      snapshotExercise(EXERCISE_BY_ID.bench_press, 'high'),
      snapshotExercise(EXERCISE_BY_ID.cardio_stairs, 'medium'),
    ]);
    expect(primaryIds).toContain('chest');
    expect(primaryIds).toContain('calves');
    expect(secondaryIds).toContain('triceps');
    expect(secondaryIds).toContain('front_delts');
    expect(secondaryIds).not.toContain('chest');
    expect(secondaryIds).not.toContain('calves');
  });
});