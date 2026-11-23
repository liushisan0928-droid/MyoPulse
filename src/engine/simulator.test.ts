import { describe, expect, it } from 'vitest';
import { createDemoScenario } from '../data/scenarios';
import { EPS } from '../types/myopulse';
import { BASE_LIFESTYLE, NOW, customSession, hoursAgo, session } from '../test/factories';
import { getTrainingDecision } from './decision';
import { diminishingSum, simulateBodyState } from './simulator';

describe('方案 A 数值验收', () => {
  it('单动作卧推高强度', () => {
    const result = simulateBodyState([session('s1', NOW, [['bench_press', 'high']])], BASE_LIFESTYLE, NOW, 0);
    expect(result.muscles.chest.rawFatigue).toBeCloseTo(100, 6);
    expect(result.muscles.front_delts.rawFatigue).toBeCloseTo(55, 6);
    expect(result.muscles.triceps.rawFatigue).toBeCloseTo(60, 6);
    expect(result.systemicFatigue).toBeCloseTo(30, 6);
  });

  it('单动作侧平举高强度', () => {
    const result = simulateBodyState([session('s1', NOW, [['lateral_raise', 'high']])], BASE_LIFESTYLE, NOW, 0);
    expect(result.muscles.side_delts.rawFatigue).toBeCloseTo(100, 6);
    expect(result.muscles.front_delts.rawFatigue).toBe(0);
    expect(result.muscles.rear_delts.rawFatigue).toBe(0);
    expect(result.muscles.triceps.rawFatigue).toBe(0);
    expect(result.systemicFatigue).toBeCloseTo(10, 6);
    expect(result.readinessScore).toBe(90);
  });

  it('多动作肩部组合', () => {
    const result = simulateBodyState([
      session('s1', NOW, [['overhead_press', 'high'], ['lateral_raise', 'medium'], ['reverse_fly', 'low']]),
    ], BASE_LIFESTYLE, NOW, 0);
    expect(result.muscles.front_delts.rawFatigue).toBeCloseTo(80, 6);
    expect(result.muscles.side_delts.rawFatigue).toBeCloseTo(103, 6);
    expect(result.muscles.side_delts.displayFatigue).toBe(100);
    expect(result.muscles.side_delts.isOverloaded).toBe(true);
    expect(result.muscles.rear_delts.rawFatigue).toBeCloseTo(60, 6);
    expect(result.muscles.triceps.rawFatigue).toBeCloseTo(60, 6);
    expect(result.muscles.upper_back.rawFatigue).toBeCloseTo(30, 6);
    expect(result.systemicFatigue).toBeCloseTo(28.84, 6);
    expect(result.readinessScore).toBe(71);
    expect(getTrainingDecision(result, BASE_LIFESTYLE).level).toBe('yellow');
  });

  it('常规三动作练胸日使用原始精度', () => {
    const result = simulateBodyState([
      session('s1', NOW, [['bench_press', 'medium'], ['incline_bench_press', 'medium'], ['chest_fly', 'medium']]),
    ], BASE_LIFESTYLE, NOW, 0);
    expect(result.muscles.chest.rawFatigue).toBeCloseTo(140.25, 6);
    expect(result.muscles.front_delts.rawFatigue).toBeCloseTo(79.6875, 6);
    expect(result.muscles.triceps.rawFatigue).toBeCloseTo(72.0375, 6);
    expect(result.systemicFatigue).toBeCloseTo(38.42, 6);
    expect(result.readinessScore).toBe(62);
    expect(result.muscles.chest.displayFatigue).toBe(100);
    expect(result.muscles.chest.isOverloaded).toBe(true);
  });

  it('粗估 + 有氧同次混用', () => {
    const result = simulateBodyState([
      session('s1', NOW, [['generic_chest', 'medium'], ['cardio_stairs', 'medium']]),
    ], BASE_LIFESTYLE, NOW, 0);
    expect(result.muscles.chest.rawFatigue).toBeCloseTo(85, 6);
    expect(result.muscles.calves.rawFatigue).toBeCloseTo(55.25, 6);
    expect(result.muscles.quads.rawFatigue).toBeCloseTo(38.25, 6);
    expect(result.systemicFatigue).toBeCloseTo(31.62, 6);
    expect(result.readinessScore).toBe(68);
  });

  it('第 4 个及以后贡献继续按 20% 递减', () => {
    expect(diminishingSum([100, 60, 60, 55], [1, 0.45, 0.2])).toBeCloseTo(150, 6);
    expect(diminishingSum([30, 30, 24, 12], [1, 0.4, 0.2])).toBeCloseTo(49.2, 6);
  });
});

describe('补丁：同时间分组不变性', () => {
  const entries: [string, 'medium'][] = [['bench_press', 'medium'], ['incline_bench_press', 'medium'], ['chest_fly', 'medium']];

  it('单 session 与同时间多 session 结果一致', () => {
    const single = simulateBodyState([session('single', NOW, entries)], BASE_LIFESTYLE, NOW, 0);
    const split = simulateBodyState([
      session('a', NOW, [entries[0]]),
      session('b', NOW, [entries[1]]),
      session('c', NOW, [entries[2]]),
    ], BASE_LIFESTYLE, NOW, 0);
    expect(split.muscles.chest.rawFatigue).toBeCloseTo(single.muscles.chest.rawFatigue, 6);
    expect(split.systemicFatigue).toBeCloseTo(single.systemicFatigue, 6);
    expect(split.readinessScore).toBe(single.readinessScore);
    expect(single.muscles.chest.rawFatigue).toBeCloseTo(140.25, 6);
    expect(single.readinessScore).toBe(62);
  });

  it('不同 performedAt 不合并', () => {
    const single = simulateBodyState([session('single', NOW, entries)], BASE_LIFESTYLE, NOW, 0);
    const separated = simulateBodyState([
      session('a', hoursAgo(2), [entries[0]]),
      session('b', hoursAgo(1), [entries[1]]),
      session('c', NOW, [entries[2]]),
    ], BASE_LIFESTYLE, NOW, 0);
    expect(separated.systemicFatigue).not.toBeCloseTo(single.systemicFatigue, 6);
  });
});

describe('补丁：EPS 跨模块一致', () => {
  it('10 + EPS/2 同时可练且非 recovering', () => {
    const result = simulateBodyState([
      customSession('s1', NOW, { primaryWeights: { chest: (10 + EPS / 2) / 100 } }),
    ], BASE_LIFESTYLE, NOW, 0);
    const decision = getTrainingDecision(result, BASE_LIFESTYLE);
    expect(result.muscles.chest.hoursToTrainable).toBe(0);
    expect(result.muscles.chest.stage).not.toBe('recovering');
    expect(decision.trainableMuscles).toContain('chest');
  });

  it('10 + EPS*2 不可练', () => {
    const result = simulateBodyState([
      customSession('s1', NOW, { primaryWeights: { chest: (10 + EPS * 2) / 100 } }),
    ], BASE_LIFESTYLE, NOW, 0);
    const decision = getTrainingDecision(result, BASE_LIFESTYLE);
    expect(result.muscles.chest.hoursToTrainable).toBeGreaterThan(0);
    expect(result.muscles.chest.stage).toBe('recovering');
    expect(decision.trainableMuscles).not.toContain('chest');
  });
});

describe('睡眠惩罚与演示情景', () => {
  it('睡眠惩罚不随 deltaHours 衰减', () => {
    const scenario = createDemoScenario('scenario_1', NOW);
    const current = simulateBodyState(scenario.workoutSessions, scenario.lifestyleScenario, NOW, 0);
    const future = simulateBodyState(scenario.workoutSessions, scenario.lifestyleScenario, NOW, 72);
    expect(current.readinessScore).toBe(34);
    expect(future.readinessScore).toBe(78);
  });

  it('情景一数值', () => {
    const scenario = createDemoScenario('scenario_1', NOW);
    const result = simulateBodyState(scenario.workoutSessions, scenario.lifestyleScenario, NOW, 0);
    expect(result.localMultiplier).toBeCloseTo(0.55, 6);
    expect(result.readinessScore).toBe(34);
    expect(result.muscles.quads.rawFatigue).toBeCloseTo(124.5, 6);
    expect(result.muscles.glutes.rawFatigue).toBeCloseTo(104, 6);
    expect(result.muscles.calves.rawFatigue).toBeCloseTo(62.75, 6);
    expect(result.muscles.calves.hoursToTrainable).toBe(35);
    expect(result.muscles.calves.hoursToFullRecovery).toBe(42);
  });

  it('情景二数值与推类警示', () => {
    const scenario = createDemoScenario('scenario_2', NOW);
    const result = simulateBodyState(scenario.workoutSessions, scenario.lifestyleScenario, NOW, 0);
    expect(result.readinessScore).toBe(99);
    expect(result.muscles.chest.rawFatigue).toBe(0);
    expect(result.muscles.triceps.rawFatigue).toBeCloseTo(73.130952, 5);
    expect(result.muscles.front_delts.rawFatigue).toBeCloseTo(32.380952, 5);
    expect(getTrainingDecision(result, scenario.lifestyleScenario).synergyRisks.some((risk) => risk.pattern === 'push')).toBe(true);
  });

  it('情景三绿色窗口', () => {
    const scenario = createDemoScenario('scenario_3', NOW);
    const result = simulateBodyState(scenario.workoutSessions, scenario.lifestyleScenario, NOW, 0);
    expect(result.localMultiplier).toBeCloseTo(1.35, 6);
    expect(result.readinessScore).toBe(100);
    expect(result.muscles.chest.stage).toBe('golden');
    expect(result.muscles.lats.stage).toBe('golden');
    expect(result.muscles.upper_back.stage).toBe('golden');
  });

  it('重放不修改原始 session', () => {
    const sessions = [session('s1', NOW, [['bench_press', 'high']])];
    const before = JSON.stringify(sessions);
    simulateBodyState(sessions, BASE_LIFESTYLE, NOW, 72);
    expect(JSON.stringify(sessions)).toBe(before);
  });
});
