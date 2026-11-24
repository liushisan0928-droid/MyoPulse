import { describe, expect, it } from 'vitest';
import {
  clampDeltaHours,
  lockAnchor,
  MAX_DELTA_HOURS,
  resolveSimulationNow,
  shouldLockPreview,
} from './previewClock';
import { calculateCoverage } from '../engine/coverage';
import { NOW, session } from '../test/factories';

describe('预览时钟锚点（补丁第 6 节）', () => {
  it('deltaHours > 0 或播放期间必须锁定预览', () => {
    expect(shouldLockPreview(0, false)).toBe(false);
    expect(shouldLockPreview(1, false)).toBe(true);
    expect(shouldLockPreview(0, true)).toBe(true);
    expect(shouldLockPreview(72, true)).toBe(true);
  });

  it('锚点一次性冻结：锁定后不随真实时间刷新而漂移', () => {
    const anchor = lockAnchor(null, NOW);
    expect(anchor).toBe(NOW);
    const laterRealNow = NOW + 6 * 3_600_000;
    expect(lockAnchor(anchor, laterRealNow)).toBe(NOW);
    expect(resolveSimulationNow(laterRealNow, anchor)).toBe(NOW);
    expect(resolveSimulationNow(laterRealNow, null)).toBe(laterRealNow);
  });

  it('滑块范围钳制在 0~72 且步长为整数小时', () => {
    expect(clampDeltaHours(-5)).toBe(0);
    expect(clampDeltaHours(72.4)).toBe(MAX_DELTA_HOURS);
    expect(clampDeltaHours(36.6)).toBe(37);
    expect(clampDeltaHours(Number.NaN)).toBe(0);
  });

  it('历史覆盖只随真实时间计算：deltaHours 0→72 覆盖集合不变', () => {
    const sessions = [session('s1', NOW - 20 * 3_600_000, [['bench_press', 'high']])];
    const atNow = calculateCoverage(sessions, NOW, 14, []);
    const previewAnchor = lockAnchor(null, NOW);
    // 即使推演目标漂移到 +72h，覆盖回顾仍传入 realNowMs
    const atPreview = calculateCoverage(sessions, resolveSimulationNow(NOW, previewAnchor), 14, []);
    expect(atPreview.muscles).toEqual(atNow.muscles);
    expect(atPreview.realNowMs).toBe(NOW);
  });
});