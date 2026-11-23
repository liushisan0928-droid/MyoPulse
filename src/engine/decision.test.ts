import { describe, expect, it } from 'vitest';
import { createDemoScenario } from '../data/scenarios';
import { BASE_LIFESTYLE, NOW, session } from '../test/factories';
import { detectSynergyRisks, getTrainingDecision } from './decision';
import { simulateBodyState } from './simulator';

describe('决策引擎', () => {
  it('无训练但睡眠 5h 必亮红灯并包含补觉提示', () => {
    const scenario = { ...BASE_LIFESTYLE, sleepHours: 5 };
    const result = simulateBodyState([], scenario, NOW, 0);
    const decision = getTrainingDecision(result, scenario);
    expect(decision.level).toBe('red');
    expect(decision.recommendation).toContain('当前情景假设持续睡眠不足 5.5h，调高睡眠参数可模拟补觉状态');
    expect(decision.recommendedMuscles).toEqual([]);
    expect(decision.alternativeSuggestions).toEqual([]);
  });

  it('红灯协同只解释风险，不推荐替代动作', () => {
    const scenario = createDemoScenario('scenario_2', NOW);
    const result = simulateBodyState(scenario.workoutSessions, scenario.lifestyleScenario, NOW, 0);
    const decision = getTrainingDecision({ ...result, readinessScore: 40 }, scenario.lifestyleScenario);
    expect(decision.level).toBe('red');
    expect(decision.synergyRisks.some((risk) => risk.pattern === 'push')).toBe(true);
    expect(decision.recommendedMuscles).toEqual([]);
    expect(decision.alternativeSuggestions).toEqual([]);
    expect(decision.recommendation).not.toContain('夹胸');
  });

  it('拉类协同纳入 upper_back', () => {
    const result = simulateBodyState([], BASE_LIFESTYLE, NOW, 0);
    const muscles = { ...result.muscles };
    muscles.biceps = { ...muscles.biceps, rawFatigue: 50 };
    const risks = detectSynergyRisks(muscles);
    expect(risks.some((risk) => risk.pattern === 'pull')).toBe(true);
  });

  it('upper_back 就绪且 lats 疲劳也触发拉类风险', () => {
    const result = simulateBodyState([], BASE_LIFESTYLE, NOW, 0);
    const muscles = { ...result.muscles };
    muscles.lats = { ...muscles.lats, rawFatigue: 50 };
    const risks = detectSynergyRisks(muscles);
    expect(risks.some((risk) => risk.pattern === 'pull' && risk.primaryMuscle === 'upper_back')).toBe(true);
  });

  it('绿灯优先推荐 golden', () => {
    const scenario = createDemoScenario('scenario_3', NOW);
    const result = simulateBodyState(scenario.workoutSessions, scenario.lifestyleScenario, NOW, 0);
    const decision = getTrainingDecision(result, scenario.lifestyleScenario);
    expect(decision.level).toBe('green');
    expect(decision.recommendedMuscles.length).toBeGreaterThan(0);
    expect(result.muscles[decision.recommendedMuscles[0]].stage).toBe('golden');
  });

  it('睡眠 5.5h 触发黄灯而非红灯', () => {
    const scenario = { ...BASE_LIFESTYLE, sleepHours: 5.5 };
    const result = simulateBodyState([session('s1', NOW, [['bench_press', 'high']])], scenario, NOW, 0);
    expect(getTrainingDecision(result, scenario).level).toBe('yellow');
  });
});
