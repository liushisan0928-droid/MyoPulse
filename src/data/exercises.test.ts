import { describe, expect, it } from 'vitest';
import { EXERCISES, EXERCISE_COUNTS, snapshotExercise, validateExerciseLibrary } from './exercises';
import { createDemoScenario } from './scenarios';
import { NOW, hoursAgo } from '../test/factories';

describe('动作库启动校验', () => {
  it('包含 25 个具体动作和 6 个粗估模板', () => {
    expect(EXERCISE_COUNTS).toEqual({ exercises: 25, genericTemplates: 6, total: 31 });
    expect(validateExerciseLibrary(EXERCISES)).toEqual([]);
  });

  it('动作 ID 唯一且主练协同互斥', () => {
    const ids = EXERCISES.map((entry) => entry.exerciseId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of EXERCISES) {
      for (const id of Object.keys(entry.primaryWeights)) {
        expect(entry.secondaryWeights).not.toHaveProperty(id);
      }
    }
  });

  it('快照复制权重，不共享动作库引用', () => {
    const definition = EXERCISES[0];
    const snapshot = snapshotExercise(definition, 'high');
    expect(snapshot.primaryWeights).toEqual(definition.primaryWeights);
    expect(snapshot.primaryWeights).not.toBe(definition.primaryWeights);
    expect(snapshot.secondaryWeights).not.toBe(definition.secondaryWeights);
  });
});

describe('演示情景生成器', () => {
  it('使用冻结 demoAnchorMs 生成绝对 performedAt', () => {
    const scenario = createDemoScenario('scenario_1', NOW);
    expect(scenario.demoAnchorMs).toBe(NOW);
    expect(scenario.workoutSessions[0].performedAt).toBe(hoursAgo(18));
    expect(scenario.workoutSessions[1].performedAt).toBe(hoursAgo(4));
    expect(scenario.workoutSessions.every((item) => item.createdAt === NOW)).toBe(true);
  });

  it('三个情景 ID 与时间戳确定', () => {
    for (const id of ['scenario_1', 'scenario_2', 'scenario_3'] as const) {
      const scenario = createDemoScenario(id, NOW);
      expect(scenario.id).toBe(id);
      expect(scenario.workoutSessions.length).toBe(2);
      expect(scenario.workoutSessions.every((item) => Number.isFinite(item.performedAt))).toBe(true);
    }
  });
});
