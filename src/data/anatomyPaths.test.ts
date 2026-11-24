import { describe, expect, it } from 'vitest';
import { MUSCLE_IDS } from './muscles';
import { ANTERIOR_ANATOMY, POSTERIOR_ANATOMY } from './anatomyPaths';
import type { MuscleId } from '../types/myopulse';

function mountedIds(parts: { muscleId: MuscleId | null }[]): Set<MuscleId> {
  return new Set(parts.map((part) => part.muscleId).filter((id): id is MuscleId => id !== null));
}

describe('v2.3 解剖挂载（14 唯一肌群 ID）', () => {
  it('正背面合计挂载全部 14 个唯一肌群 ID', () => {
    const all = new Set([...mountedIds(ANTERIOR_ANATOMY), ...mountedIds(POSTERIOR_ANATOMY)]);
    expect(all.size).toBe(14);
    for (const id of MUSCLE_IDS) expect(all.has(id)).toBe(true);
  });

  it('side_delts 在正面与背面肩外侧双面挂载同一 ID', () => {
    expect(mountedIds(ANTERIOR_ANATOMY).has('side_delts')).toBe(true);
    expect(mountedIds(POSTERIOR_ANATOMY).has('side_delts')).toBe(true);
    const front = ANTERIOR_ANATOMY.find((part) => part.muscleId === 'side_delts');
    const back = POSTERIOR_ANATOMY.find((part) => part.muscleId === 'side_delts');
    expect(front?.paths.length).toBeGreaterThan(0);
    expect(back?.paths.length).toBeGreaterThan(0);
  });

  it('upper_back 独立于背阔肌挂载（不与 lats 共用同一解剖部件）', () => {
    const upperBackParts = POSTERIOR_ANATOMY.filter((part) => part.muscleId === 'upper_back');
    const latsParts = POSTERIOR_ANATOMY.filter((part) => part.muscleId === 'lats');
    expect(upperBackParts.length).toBeGreaterThan(0);
    expect(latsParts.length).toBeGreaterThan(0);
    const upperSources = new Set(upperBackParts.map((part) => part.sourceMuscle));
    const latsSources = new Set(latsParts.map((part) => part.sourceMuscle));
    for (const source of latsSources) expect(upperSources.has(source)).toBe(false);
  });

  it('挂载视图符合 PRD 挂载表：前束/二头/股四仅在正面，三头/小腿仅在背面', () => {
    const front = mountedIds(ANTERIOR_ANATOMY);
    const back = mountedIds(POSTERIOR_ANATOMY);
    for (const id of ['chest', 'front_delts', 'biceps', 'abs', 'quads'] as MuscleId[]) {
      expect(front.has(id)).toBe(true);
      expect(back.has(id)).toBe(false);
    }
    for (const id of ['rear_delts', 'lats', 'upper_back', 'lower_back', 'triceps', 'glutes', 'hamstrings', 'calves'] as MuscleId[]) {
      expect(back.has(id)).toBe(true);
      expect(front.has(id)).toBe(false);
    }
  });

  it('所有路径均为合法闭合 SVG path 数据', () => {
    for (const part of [...ANTERIOR_ANATOMY, ...POSTERIOR_ANATOMY]) {
      for (const path of part.paths) {
        expect(path).toMatch(/^M[\d. -]+(?:L[\d. -]+)+Z$/);
      }
    }
  });
});