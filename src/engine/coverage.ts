import { MUSCLES } from '../data/muscles';
import {
  COVERAGE_SECONDARY_THRESHOLD,
  EFFECTIVE_STIM_THRESHOLD,
  type CoverageResult,
  type CoverageWindowDays,
  type MuscleCoverageResult,
  type MuscleId,
  type WorkoutSession,
} from '../types/myopulse';
import { calculateGroupLoad, groupSessionsForReplay } from './simulator';

const DAY_MS = 24 * 3_600_000;

export function calculateCoverage(
  workoutSessions: WorkoutSession[],
  realNowMs: number,
  windowDays: CoverageWindowDays = 14,
  ignoredCoverageMuscles: MuscleId[] = [],
): CoverageResult {
  const windowStartMs = realNowMs - windowDays * DAY_MS;
  const windowSessions = workoutSessions.filter(
    (session) => session.performedAt >= windowStartMs && session.performedAt <= realNowMs,
  );
  const groups = groupSessionsForReplay(windowSessions, realNowMs);
  const ignored = new Set(ignoredCoverageMuscles);
  const lastCoveredAt = Object.fromEntries(MUSCLES.map(({ id }) => [id, null])) as Record<MuscleId, number | null>;

  for (const group of groups) {
    const load = calculateGroupLoad(group);
    for (const muscle of MUSCLES) {
      const added = load.addedFatigue[muscle.id];
      const primaryParticipation = load.primaryMuscles.has(muscle.id);
      const covered = (primaryParticipation && added >= EFFECTIVE_STIM_THRESHOLD)
        || added >= COVERAGE_SECONDARY_THRESHOLD;
      if (covered) lastCoveredAt[muscle.id] = group.performedAt;
    }
  }

  const muscles = Object.fromEntries(
    MUSCLES.map((muscle): [MuscleId, MuscleCoverageResult] => [muscle.id, {
      muscleId: muscle.id,
      covered: lastCoveredAt[muscle.id] !== null,
      ignored: ignored.has(muscle.id),
      lastCoveredAt: lastCoveredAt[muscle.id],
    }]),
  ) as Record<MuscleId, MuscleCoverageResult>;

  return {
    windowDays,
    realNowMs,
    subtitle: `仅基于最近 ${windowDays} 天已录入记录，未记录不代表未训练，不构成漏练或失衡判定。`,
    muscles,
  };
}
