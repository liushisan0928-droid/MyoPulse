export const TRAINABLE_FATIGUE = 10;
export const MAX_RAW_FATIGUE = 150;
export const DISPLAY_FATIGUE_CAP = 100;

export type MuscleId =
  | 'chest'
  | 'front_delts'
  | 'biceps'
  | 'abs'
  | 'quads'
  | 'lats'
  | 'lower_back'
  | 'rear_delts'
  | 'triceps'
  | 'glutes'
  | 'hamstrings'
  | 'calves';

export type Intensity = 'low' | 'medium' | 'high';
export type CaloricPhase = 'deficit' | 'maintenance' | 'surplus';
export type ProteinStatus = 'low' | 'adequate' | 'high';
export type MuscleStage = 'untrained' | 'fatigued' | 'recovering' | 'golden' | 'detraining';
export type DecisionLevel = 'red' | 'yellow' | 'green';
export type BodyView = 'front' | 'back';

export interface WorkoutLog {
  id: string;
  templateId: string;
  name: string;
  category: 'strength' | 'cardio' | 'single';
  intensity: Intensity;
  timestamp: number;
  muscleWeights: Partial<Record<MuscleId, number>>;
  systemicLoad: number;
}

export interface LifestyleScenario {
  sleepHours: number;
  caloricPhase: CaloricPhase;
  proteinStatus: ProteinStatus;
}

export interface MuscleSimulationResult {
  muscleId: MuscleId;
  rawFatigue: number;
  displayFatigue: number;
  isOverloaded: boolean;
  stage: MuscleStage;
  hoursToTrainable: number;
  hoursToFullRecovery: number;
  hoursSinceTrained: number | null;
}

export interface BodySimulationResult {
  muscles: Record<MuscleId, MuscleSimulationResult>;
  systemicFatigue: number;
  readinessScore: number;
}

export type TrainingPattern = 'push' | 'pull' | 'lower_body';

export interface SynergyRisk {
  pattern: TrainingPattern;
  primaryMuscle: MuscleId;
  fatiguedMuscles: MuscleId[];
  message: string;
}

export interface TrainingDecision {
  level: DecisionLevel;
  title: string;
  recommendation: string;
  trainableMuscles: MuscleId[];
  recommendedMuscles: MuscleId[];
  synergyRisks: SynergyRisk[];
}

export interface MuscleDefinition {
  id: MuscleId;
  name: string;
  category: string;
  baseRecoveryHours: number;
  view: BodyView;
}

export interface WorkoutTemplate {
  templateId: string;
  name: string;
  category: 'strength' | 'cardio';
  muscleWeights: Partial<Record<MuscleId, number>>;
  systemicLoad: number;
}
