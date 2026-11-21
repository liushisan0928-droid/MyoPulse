import { DEFAULT_LIFESTYLE } from '../data/myopulse';
import type { LifestyleScenario, WorkoutLog } from '../types/myopulse';

const LOGS_KEY = 'myopulse_v22_workout_logs';
const LIFESTYLE_KEY = 'myopulse_v22_lifestyle_scenario';

export function loadWorkoutLogs(): WorkoutLog[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LOGS_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (log): log is WorkoutLog =>
        typeof log === 'object' &&
        log !== null &&
        typeof log.id === 'string' &&
        typeof log.timestamp === 'number' &&
        typeof log.muscleWeights === 'object',
    );
  } catch {
    return [];
  }
}

export function saveWorkoutLogs(logs: WorkoutLog[]): void {
  localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
}

export function loadLifestyleScenario(): LifestyleScenario {
  try {
    const parsed = JSON.parse(localStorage.getItem(LIFESTYLE_KEY) ?? 'null') as Partial<LifestyleScenario> | null;
    if (!parsed) return DEFAULT_LIFESTYLE;
    return {
      sleepHours: typeof parsed.sleepHours === 'number' ? parsed.sleepHours : DEFAULT_LIFESTYLE.sleepHours,
      caloricPhase: parsed.caloricPhase ?? DEFAULT_LIFESTYLE.caloricPhase,
      proteinStatus: parsed.proteinStatus ?? DEFAULT_LIFESTYLE.proteinStatus,
    };
  } catch {
    return DEFAULT_LIFESTYLE;
  }
}

export function saveLifestyleScenario(scenario: LifestyleScenario): void {
  localStorage.setItem(LIFESTYLE_KEY, JSON.stringify(scenario));
}
