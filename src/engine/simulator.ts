import { MUSCLES } from '../data/muscles';
import {
  DISPLAY_FATIGUE_CAP,
  EFFECTIVE_STIM_THRESHOLD,
  EPS,
  MAX_RAW_FATIGUE,
  MUSCLE_DIMINISHING_WEIGHTS,
  SYSTEMIC_DIMINISHING_WEIGHTS,
  TRAINABLE_FATIGUE,
  type BodySimulationResult,
  type Intensity,
  type LifestyleScenario,
  type LoggedExercise,
  type MuscleId,
  type MuscleSimulationResult,
  type MuscleStage,
  type WorkoutSession,
} from '../types/myopulse';
import { ceilWithEps, exceedsThreshold, isTrainable } from './thresholds';

const HOUR_MS = 3_600_000;

export const INTENSITY_MULTIPLIER: Record<Intensity, number> = {
  low: 0.60,
  medium: 0.85,
  high: 1.00,
};

export interface LogicalTrainingGroup {
  performedAt: number;
  sessionIds: string[];
  exercises: LoggedExercise[];
}

export interface GroupLoad {
  addedFatigue: Record<MuscleId, number>;
  systemicLoad: number;
  primaryMuscles: Set<MuscleId>;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function diminishingSum(values: number[], weights: readonly number[]): number {
  const sorted = [...values].filter((value) => value > 0).sort((a, b) => b - a);
  return sorted.reduce((sum, value, index) => {
    const weight = index < weights.length ? weights[index] : weights[weights.length - 1];
    return sum + value * weight;
  }, 0);
}

export function getSleepFactor(sleepHours: number): number {
  if (sleepHours < 5.5) return 0.70;
  if (sleepHours < 6.5) return 0.85;
  if (sleepHours < 7.0) return 0.95;
  if (sleepHours < 8.0) return 1.00;
  if (sleepHours <= 9.0) return 1.12;
  return 1.15;
}

export function getRecoveryFactors(scenario: LifestyleScenario) {
  const sleepFactor = getSleepFactor(scenario.sleepHours);
  const caloricFactor = { deficit: 0.85, maintenance: 1.00, surplus: 1.15 }[scenario.caloricPhase];
  const proteinFactor = { low: 0.82, adequate: 1.00, high: 1.10 }[scenario.proteinStatus];
  const localMultiplier = clamp(sleepFactor * caloricFactor * proteinFactor, 0.55, 1.35);
  const sleepPenalty = scenario.sleepHours < 5.5 ? 22 : scenario.sleepHours < 6.5 ? 12 : 0;
  return {
    localMultiplier,
    systemicRecoveryRate: 1.8 * sleepFactor * caloricFactor,
    sleepPenalty,
  };
}

export function groupSessionsForReplay(sessions: WorkoutSession[], targetMs: number): LogicalTrainingGroup[] {
  const sorted = sessions
    .filter((session) => session.performedAt <= targetMs)
    .sort((a, b) => a.performedAt - b.performedAt || a.createdAt - b.createdAt || a.id.localeCompare(b.id));

  const groups = new Map<number, LogicalTrainingGroup>();
  for (const session of sorted) {
    const existing = groups.get(session.performedAt);
    if (existing) {
      existing.sessionIds.push(session.id);
      existing.exercises.push(...session.exercises);
    } else {
      groups.set(session.performedAt, {
        performedAt: session.performedAt,
        sessionIds: [session.id],
        exercises: [...session.exercises],
      });
    }
  }
  return [...groups.values()];
}

function emptyFatigueRecord(): Record<MuscleId, number> {
  return Object.fromEntries(MUSCLES.map(({ id }) => [id, 0])) as Record<MuscleId, number>;
}

export function calculateGroupLoad(group: LogicalTrainingGroup): GroupLoad {
  const contributions = Object.fromEntries(MUSCLES.map(({ id }) => [id, [] as number[]])) as Record<MuscleId, number[]>;
  const systemicContributions: number[] = [];
  const primaryMuscles = new Set<MuscleId>();

  for (const exercise of group.exercises) {
    const intensity = INTENSITY_MULTIPLIER[exercise.intensity];
    for (const muscle of MUSCLES) {
      const primary = exercise.primaryWeights[muscle.id] ?? 0;
      const secondary = exercise.secondaryWeights[muscle.id] ?? 0;
      const weight = primary + secondary;
      if (primary > 0) primaryMuscles.add(muscle.id);
      if (weight > 0) contributions[muscle.id].push(weight * intensity * 100);
    }
    if (exercise.systemicLoad > 0) systemicContributions.push(exercise.systemicLoad * intensity);
  }

  const addedFatigue = Object.fromEntries(
    MUSCLES.map(({ id }) => [id, diminishingSum(contributions[id], MUSCLE_DIMINISHING_WEIGHTS)]),
  ) as Record<MuscleId, number>;

  return {
    addedFatigue,
    systemicLoad: diminishingSum(systemicContributions, SYSTEMIC_DIMINISHING_WEIGHTS),
    primaryMuscles,
  };
}

function getMuscleStage(
  rawFatigue: number,
  hoursSinceTrained: number | null,
  actualRecoveryHours: number,
): MuscleStage {
  if (hoursSinceTrained === null && isTrainable(rawFatigue)) return 'untrained';
  if (exceedsThreshold(rawFatigue, 50)) return 'fatigued';
  if (!isTrainable(rawFatigue)) return 'recovering';
  if (hoursSinceTrained !== null && hoursSinceTrained <= actualRecoveryHours + 48 + EPS) return 'golden';
  return 'detraining';
}

export function simulateBodyState(
  workoutSessions: WorkoutSession[],
  scenario: LifestyleScenario,
  nowMs: number,
  deltaHours = 0,
): BodySimulationResult {
  const targetMs = nowMs + deltaHours * HOUR_MS;
  const { localMultiplier, systemicRecoveryRate, sleepPenalty } = getRecoveryFactors(scenario);
  const rawFatigue = emptyFatigueRecord();
  const lastEffectiveTrainedMs = Object.fromEntries(MUSCLES.map(({ id }) => [id, null])) as Record<MuscleId, number | null>;
  let systemicFatigue = 0;

  const groups = groupSessionsForReplay(workoutSessions, targetMs);
  let cursorMs = groups.length > 0 ? groups[0].performedAt : targetMs;

  const recoverFor = (intervalHours: number) => {
    if (intervalHours <= 0) return;
    for (const muscle of MUSCLES) {
      const effectiveRate = (100 / muscle.baseRecoveryHours) * localMultiplier;
      rawFatigue[muscle.id] = Math.max(0, rawFatigue[muscle.id] - effectiveRate * intervalHours);
    }
    systemicFatigue = Math.max(0, systemicFatigue - systemicRecoveryRate * intervalHours);
  };

  for (const group of groups) {
    recoverFor(Math.max(0, (group.performedAt - cursorMs) / HOUR_MS));
    const load = calculateGroupLoad(group);
    for (const muscle of MUSCLES) {
      const added = load.addedFatigue[muscle.id];
      rawFatigue[muscle.id] = Math.min(MAX_RAW_FATIGUE, Math.max(0, rawFatigue[muscle.id]) + added);
      if (added >= EFFECTIVE_STIM_THRESHOLD) lastEffectiveTrainedMs[muscle.id] = group.performedAt;
    }
    systemicFatigue = Math.min(MAX_RAW_FATIGUE, Math.max(0, systemicFatigue) + load.systemicLoad);
    cursorMs = group.performedAt;
  }

  recoverFor(Math.max(0, (targetMs - cursorMs) / HOUR_MS));

  const muscles = Object.fromEntries(
    MUSCLES.map((muscle): [MuscleId, MuscleSimulationResult] => {
      const raw = rawFatigue[muscle.id];
      const actualRecoveryHours = muscle.baseRecoveryHours / localMultiplier;
      const effectiveRate = 100 / actualRecoveryHours;
      const lastTrained = lastEffectiveTrainedMs[muscle.id];
      const hoursSinceTrained = lastTrained === null ? null : (targetMs - lastTrained) / HOUR_MS;
      return [muscle.id, {
        muscleId: muscle.id,
        rawFatigue: raw,
        displayFatigue: Math.min(DISPLAY_FATIGUE_CAP, Math.round(raw)),
        isOverloaded: exceedsThreshold(raw, DISPLAY_FATIGUE_CAP),
        stage: getMuscleStage(raw, hoursSinceTrained, actualRecoveryHours),
        hoursToTrainable: isTrainable(raw) ? 0 : ceilWithEps((raw - TRAINABLE_FATIGUE) / effectiveRate),
        hoursToFullRecovery: raw <= EPS ? 0 : ceilWithEps(raw / effectiveRate),
        hoursSinceTrained,
      }];
    }),
  ) as Record<MuscleId, MuscleSimulationResult>;

  return {
    muscles,
    systemicFatigue,
    readinessScore: clamp(Math.round(100 - systemicFatigue - sleepPenalty), 10, 100),
    localMultiplier,
  };
}
