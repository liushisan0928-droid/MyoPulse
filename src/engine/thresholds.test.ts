import { describe, expect, it } from 'vitest';
import { EPS, TRAINABLE_FATIGUE } from '../types/myopulse';
import { ceilWithEps, exceedsThreshold, isTrainable } from './thresholds';

describe('统一阈值与浮点容差', () => {
  it('ceilWithEps 避免 22h 被算成 23h', () => {
    expect(ceilWithEps(22)).toBe(22);
    expect(ceilWithEps(22.000000000000004)).toBe(22);
    expect(ceilWithEps(21.999999999999996)).toBe(22);
    expect(ceilWithEps(22.000002)).toBe(23);
    expect(ceilWithEps(EPS)).toBe(0);
    expect(ceilWithEps(EPS + 1e-12)).toBe(1);
  });

  it('isTrainable 统一 10 + EPS 边界', () => {
    expect(isTrainable(TRAINABLE_FATIGUE)).toBe(true);
    expect(isTrainable(TRAINABLE_FATIGUE + EPS / 2)).toBe(true);
    expect(isTrainable(TRAINABLE_FATIGUE + EPS * 2)).toBe(false);
  });

  it('exceedsThreshold 使用同一容差', () => {
    expect(exceedsThreshold(40 + EPS / 2, 40)).toBe(false);
    expect(exceedsThreshold(40 + EPS * 2, 40)).toBe(true);
    expect(exceedsThreshold(100 + EPS / 2, 100)).toBe(false);
    expect(exceedsThreshold(100 + EPS * 2, 100)).toBe(true);
  });
});
