import { INTENSITY_MULTIPLIER, MUSCLES } from '../data/myopulse';
import {
  DISPLAY_FATIGUE_CAP,
  MAX_RAW_FATIGUE,
  TRAINABLE_FATIGUE,
  type LegacyBodySimulationResult,
  type LegacyMuscleId,
  type LegacyMuscleSimulationResult,
  type LifestyleScenario,
  type MuscleStage,
  type WorkoutLog,
} from '../types/myopulse';

const HOUR_MS = 3_600_000;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function getSleepFactor(sleepHours: number): number {
  if (sleepHours < 5.5) return 0.7;
  if (sleepHours < 6.5) return 0.85;
  if (sleepHours < 7) return 0.95;
  if (sleepHours < 8) return 1;
  if (sleepHours <= 9) return 1.12;
  return 1.15;
}

export function getRecoveryFactors(scenario: LifestyleScenario) {
  const sleepFactor = getSleepFactor(scenario.sleepHours);
  const caloricFactor = { deficit: 0.85, maintenance: 1, surplus: 1.15 }[scenario.caloricPhase];
  const proteinFactor = { low: 0.82, adequate: 1, high: 1.1 }[scenario.proteinStatus];
  const localMultiplier = clamp(sleepFactor * caloricFactor * proteinFactor, 0.55, 1.35);
  const sleepPenalty = scenario.sleepHours < 5.5 ? 22 : scenario.sleepHours < 6.5 ? 12 : 0;

  return {
    localMultiplier,
    systemicRecoveryRate: 1.8 * sleepFactor * caloricFactor,
    sleepPenalty,
  };
}

function createRawFatigueState(): Record<LegacyMuscleId, number> {
  return Object.fromEntries(MUSCLES.map(({ id }) => [id, 0])) as Record<LegacyMuscleId, number>;
}

function createLastTrainedState(): Record<LegacyMuscleId, number | null> {
  return Object.fromEntries(MUSCLES.map(({ id }) => [id, null])) as Record<LegacyMuscleId, number | null>;
}

function getMuscleStage(
  rawFatigue: number,
  hoursSinceTrained: number | null,
  actualRecoveryHours: number,
): MuscleStage {
  if (hoursSinceTrained === null && rawFatigue <= TRAINABLE_FATIGUE) return 'untrained';
  if (rawFatigue > 50) return 'fatigued';
  if (rawFatigue > TRAINABLE_FATIGUE) return 'recovering';
  if (hoursSinceTrained !== null && hoursSinceTrained <= actualRecoveryHours + 48) return 'golden';
  return 'detraining';
}

export function simulateBodyState(
  workoutLogs: WorkoutLog[],
  scenario: LifestyleScenario,
  nowMs: number,
  deltaHours = 0,
): LegacyBodySimulationResult {
  const targetMs = nowMs + Math.max(0, deltaHours) * HOUR_MS;
  const { localMultiplier, systemicRecoveryRate, sleepPenalty } = getRecoveryFactors(scenario);
  const rawFatigue = createRawFatigueState();
  const lastEffectiveTrainedMs = createLastTrainedState();
  let systemicFatigue = 0;

  const sortedLogs = workoutLogs
    .filter((log) => log.timestamp <= targetMs)
    .sort((a, b) => a.timestamp - b.timestamp);

  let cursorMs = sortedLogs.length > 0 ? sortedLogs[0].timestamp : targetMs;

  const recoverFor = (intervalHours: number) => {
    if (intervalHours <= 0) return;
    for (const muscle of MUSCLES) {
      const effectiveRate = (100 / muscle.baseRecoveryHours) * localMultiplier;
      rawFatigue[muscle.id] = Math.max(0, rawFatigue[muscle.id] - effectiveRate * intervalHours);
    }
    systemicFatigue = Math.max(0, systemicFatigue - systemicRecoveryRate * intervalHours);
  };

  for (const log of sortedLogs) {
    recoverFor(Math.max(0, (log.timestamp - cursorMs) / HOUR_MS));
    const intensity = INTENSITY_MULTIPLIER[log.intensity];

    for (const [muscleId, weight] of Object.entries(log.muscleWeights) as [LegacyMuscleId, number][]) {
      const addedFatigue = weight * intensity * 100;
      rawFatigue[muscleId] = Math.min(
        MAX_RAW_FATIGUE,
        rawFatigue[muscleId] + addedFatigue,
      );
      if (addedFatigue >= 30) lastEffectiveTrainedMs[muscleId] = log.timestamp;
    }

    systemicFatigue = Math.min(
      MAX_RAW_FATIGUE,
      systemicFatigue + log.systemicLoad * intensity,
    );
    cursorMs = log.timestamp;
  }

  recoverFor(Math.max(0, (targetMs - cursorMs) / HOUR_MS));

  const muscles = Object.fromEntries(
    MUSCLES.map((muscle): [LegacyMuscleId, LegacyMuscleSimulationResult] => {
      const raw = rawFatigue[muscle.id];
      const actualRecoveryHours = muscle.baseRecoveryHours / localMultiplier;
      const effectiveRate = 100 / actualRecoveryHours;
      const lastTrained = lastEffectiveTrainedMs[muscle.id];
      const hoursSinceTrained = lastTrained === null ? null : (targetMs - lastTrained) / HOUR_MS;

      return [
        muscle.id,
        {
          muscleId: muscle.id,
          rawFatigue: raw,
          displayFatigue: Math.min(DISPLAY_FATIGUE_CAP, Math.round(raw)),
          isOverloaded: raw > DISPLAY_FATIGUE_CAP,
          stage: getMuscleStage(raw, hoursSinceTrained, actualRecoveryHours),
          hoursToTrainable:
            raw <= TRAINABLE_FATIGUE ? 0 : Math.ceil((raw - TRAINABLE_FATIGUE) / effectiveRate),
          hoursToFullRecovery: raw <= 0 ? 0 : Math.ceil(raw / effectiveRate),
          hoursSinceTrained,
        },
      ];
    }),
  ) as Record<LegacyMuscleId, LegacyMuscleSimulationResult>;

  return {
    muscles,
    systemicFatigue,
    readinessScore: clamp(Math.round(100 - systemicFatigue - sleepPenalty), 10, 100),
  };
}
