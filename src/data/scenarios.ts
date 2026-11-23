import { EXERCISE_BY_ID, snapshotExercise } from './exercises';
import type { Intensity, LifestyleScenario, WorkoutSession } from '../types/myopulse';

export type DemoScenarioId = 'scenario_1' | 'scenario_2' | 'scenario_3';

export interface DemoScenario {
  id: DemoScenarioId;
  demoAnchorMs: number;
  workoutSessions: WorkoutSession[];
  lifestyleScenario: LifestyleScenario;
}

const HOUR_MS = 3_600_000;

interface ScenarioEntry {
  exerciseId: string;
  intensity: Intensity;
  hoursAgo: number;
}

function createSession(
  scenarioId: DemoScenarioId,
  index: number,
  demoAnchorMs: number,
  entry: ScenarioEntry,
): WorkoutSession {
  const definition = EXERCISE_BY_ID[entry.exerciseId];
  if (!definition) throw new Error(`演示情景引用了未知动作：${entry.exerciseId}`);
  const performedAt = demoAnchorMs - entry.hoursAgo * HOUR_MS;
  return {
    id: `${scenarioId}_${index}`,
    performedAt,
    createdAt: demoAnchorMs,
    exercises: [snapshotExercise(definition, entry.intensity)],
    schemaVersion: 3,
  };
}

export function createDemoScenario(id: DemoScenarioId, demoAnchorMs: number): DemoScenario {
  if (!Number.isFinite(demoAnchorMs)) throw new Error('demoAnchorMs 必须是有限时间戳');

  if (id === 'scenario_1') {
    return {
      id,
      demoAnchorMs,
      workoutSessions: [
        createSession(id, 0, demoAnchorMs, { exerciseId: 'generic_lower_body', intensity: 'high', hoursAgo: 18 }),
        createSession(id, 1, demoAnchorMs, { exerciseId: 'cardio_stairs', intensity: 'medium', hoursAgo: 4 }),
      ],
      lifestyleScenario: { sleepHours: 5.0, caloricPhase: 'deficit', proteinStatus: 'low' },
    };
  }

  if (id === 'scenario_2') {
    return {
      id,
      demoAnchorMs,
      workoutSessions: [
        createSession(id, 0, demoAnchorMs, { exerciseId: 'generic_shoulders', intensity: 'high', hoursAgo: 20 }),
        createSession(id, 1, demoAnchorMs, { exerciseId: 'generic_arms', intensity: 'medium', hoursAgo: 16 }),
      ],
      lifestyleScenario: { sleepHours: 7.5, caloricPhase: 'maintenance', proteinStatus: 'adequate' },
    };
  }

  return {
    id,
    demoAnchorMs,
    workoutSessions: [
      createSession(id, 0, demoAnchorMs, { exerciseId: 'generic_back', intensity: 'medium', hoursAgo: 68 }),
      createSession(id, 1, demoAnchorMs, { exerciseId: 'generic_chest', intensity: 'high', hoursAgo: 52 }),
    ],
    lifestyleScenario: { sleepHours: 8.5, caloricPhase: 'surplus', proteinStatus: 'high' },
  };
}
