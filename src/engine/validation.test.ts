import { describe, expect, it } from 'vitest';
import { logged, session, NOW } from '../test/factories';
import { validateSessionComposition, validateWorkoutSession } from './validation';

describe('唯一训练组合校验', () => {
  it('粗估 + 有氧允许', () => {
    const result = validateSessionComposition([logged('generic_chest', 'medium'), logged('cardio_stairs', 'medium')]);
    expect(result.valid).toBe(true);
  });

  it('粗估 + 具体力量拒绝', () => {
    const result = validateSessionComposition([logged('generic_chest', 'medium'), logged('bench_press', 'medium')]);
    expect(result.valid).toBe(false);
  });

  it('粗估 + 另一粗估拒绝', () => {
    const result = validateSessionComposition([logged('generic_chest', 'medium'), logged('generic_arms', 'medium')]);
    expect(result.valid).toBe(false);
  });

  it('具体力量 + 有氧允许', () => {
    const result = validateSessionComposition([logged('bench_press', 'medium'), logged('cardio_run', 'medium')]);
    expect(result.valid).toBe(true);
  });

  it('同一动作重复添加拒绝', () => {
    const result = validateSessionComposition([logged('bench_press', 'medium'), logged('bench_press', 'high')]);
    expect(result.valid).toBe(false);
  });

  it('空训练拒绝', () => {
    expect(validateSessionComposition([]).valid).toBe(false);
  });
});

describe('session 运行时校验', () => {
  it('合法 session 通过', () => {
    expect(validateWorkoutSession(session('s1', NOW, [['bench_press', 'high']]), NOW).valid).toBe(true);
  });

  it('未来时间拒绝', () => {
    expect(validateWorkoutSession(session('s1', NOW + 1, [['bench_press', 'high']]), NOW).valid).toBe(false);
  });

  it('非法 schemaVersion 拒绝', () => {
    const invalid = { ...session('s1', NOW, [['bench_press', 'high']]), schemaVersion: 2 };
    expect(validateWorkoutSession(invalid, NOW).valid).toBe(false);
  });

  it('主练协同重复拒绝', () => {
    const invalid = session('s1', NOW, [['bench_press', 'high']]);
    invalid.exercises[0].secondaryWeights.chest = 0.2;
    expect(validateWorkoutSession(invalid, NOW).valid).toBe(false);
  });
});
