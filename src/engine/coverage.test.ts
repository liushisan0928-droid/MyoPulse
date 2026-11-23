import { describe, expect, it } from 'vitest';
import { BASE_LIFESTYLE, NOW, customSession, hoursAgo, session } from '../test/factories';
import { calculateCoverage } from './coverage';
import { simulateBodyState } from './simulator';

describe('训练覆盖', () => {
  it('cardio_walk(low) 不形成覆盖', () => {
    const sessions = [session('s1', hoursAgo(1), [['cardio_walk', 'low']])];
    const coverage = calculateCoverage(sessions, NOW, 14);
    expect(coverage.muscles.calves.covered).toBe(false);
    expect(coverage.muscles.quads.covered).toBe(false);
  });

  it('主练且累计 >= 30 才覆盖', () => {
    const sessions = [customSession('s1', hoursAgo(1), { primaryWeights: { chest: 0.30 } })];
    const coverage = calculateCoverage(sessions, NOW, 14);
    expect(coverage.muscles.chest.covered).toBe(true);
  });

  it('非主练累计 30 不覆盖，45 覆盖', () => {
    const secondary30 = [customSession('s1', hoursAgo(1), { primaryWeights: { side_delts: 1 }, secondaryWeights: { chest: 0.30 } })];
    const secondary45 = [customSession('s2', hoursAgo(1), { primaryWeights: { side_delts: 1 }, secondaryWeights: { chest: 0.45 } })];
    expect(calculateCoverage(secondary30, NOW, 14).muscles.chest.covered).toBe(false);
    expect(calculateCoverage(secondary45, NOW, 14).muscles.chest.covered).toBe(true);
  });

  it('覆盖独立于 deltaHours', () => {
    const sessions = [session('s1', hoursAgo(20), [['overhead_press', 'high'], ['lateral_raise', 'medium'], ['reverse_fly', 'low']])];
    const coverage = calculateCoverage(sessions, NOW, 14);
    simulateBodyState(sessions, BASE_LIFESTYLE, NOW, 0);
    simulateBodyState(sessions, BASE_LIFESTYLE, NOW, 72);
    const coverageAgain = calculateCoverage(sessions, NOW, 14);
    expect(coverageAgain.muscles.front_delts.covered).toBe(coverage.muscles.front_delts.covered);
    expect(coverageAgain.muscles.upper_back.covered).toBe(false);
    expect(coverageAgain.subtitle).toContain('最近 14 天');
  });

  it('暂不关注只影响展示标记', () => {
    const sessions = [session('s1', hoursAgo(1), [['bench_press', 'high']])];
    const coverage = calculateCoverage(sessions, NOW, 14, ['chest']);
    expect(coverage.muscles.chest.ignored).toBe(true);
    expect(coverage.muscles.chest.covered).toBe(true);
  });
});
