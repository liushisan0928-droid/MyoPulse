import { EXERCISE_BY_ID, snapshotExercise } from '../data/exercises';
import type { Intensity, LifestyleScenario, LoggedExercise, MuscleId, WorkoutSession } from '../types/myopulse';

export const NOW = Date.parse('2026-11-21T12:00:00.000Z');
export const HOUR_MS = 3_600_000;

export const BASE_LIFESTYLE: LifestyleScenario = {
  sleepHours: 7.5,
  caloricPhase: 'maintenance',
  proteinStatus: 'adequate',
};

export function hoursAgo(hours: number): number {
  return NOW - hours * HOUR_MS;
}

export function logged(exerciseId: string, intensity: Intensity): LoggedExercise {
  const definition = EXERCISE_BY_ID[exerciseId];
  if (!definition) throw new Error(`未知动作：${exerciseId}`);
  return snapshotExercise(definition, intensity);
}

export function session(
  id: string,
  performedAt: number,
  entries: [string, Intensity][],
  createdAt = NOW,
): WorkoutSession {
  return {
    id,
    performedAt,
    createdAt,
    exercises: entries.map(([exerciseId, intensity]) => logged(exerciseId, intensity)),
    schemaVersion: 3,
  };
}

export function customSession(
  id: string,
  performedAt: number,
  exercise: Partial<LoggedExercise> & { primaryWeights: Partial<Record<MuscleId, number>> },
): WorkoutSession {
  return {
    id,
    performedAt,
    createdAt: NOW,
    schemaVersion: 3,
    exercises: [{
      exerciseId: exercise.exerciseId ?? 'custom',
      kind: exercise.kind ?? 'exercise',
      category: exercise.category ?? 'strength',
      name: exercise.name ?? '自定义测试动作',
      intensity: exercise.intensity ?? 'high',
      primaryWeights: exercise.primaryWeights,
      secondaryWeights: exercise.secondaryWeights ?? {},
      systemicLoad: exercise.systemicLoad ?? 0,
    }],
  };
}
