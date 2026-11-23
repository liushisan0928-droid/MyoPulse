export const TRAINABLE_FATIGUE = 10;
export const MAX_RAW_FATIGUE = 150;
export const DISPLAY_FATIGUE_CAP = 100;
export const EFFECTIVE_STIM_THRESHOLD = 30;
export const COVERAGE_SECONDARY_THRESHOLD = 45;
export const EPS = 1e-6;

export const MUSCLE_DIMINISHING_WEIGHTS = [1.0, 0.45, 0.20] as const;
export const SYSTEMIC_DIMINISHING_WEIGHTS = [1.0, 0.40, 0.20] as const;

export type BodyRegion = 'chest' | 'shoulders' | 'back' | 'arms' | 'core' | 'legs';
export type BodyView = 'front' | 'back';

export type MuscleId =
  | 'chest'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'lats'
  | 'upper_back'
  | 'lower_back'
  | 'biceps'
  | 'triceps'
  | 'abs'
  | 'quads'
  | 'glutes'
  | 'hamstrings'
  | 'calves';

export type Intensity = 'low' | 'medium' | 'high';
export type CaloricPhase = 'deficit' | 'maintenance' | 'surplus';
export type ProteinStatus = 'low' | 'adequate' | 'high';
export type MuscleStage = 'untrained' | 'fatigued' | 'recovering' | 'golden' | 'detraining';
export type DecisionLevel = 'red' | 'yellow' | 'green';
export type ExerciseKind = 'exercise' | 'generic_template';
export type ExerciseCategory = 'strength' | 'cardio';
export type CoverageWindowDays = 7 | 14 | 30;

export interface MuscleDefinition {
  id: MuscleId;
  name: string;
  region: BodyRegion;
  category: string;
  baseRecoveryHours: number;
  view: BodyView | 'both';
}

export interface ExerciseDefinition {
  exerciseId: string;
  kind: ExerciseKind;
  name: string;
  aliases: string[];
  category: ExerciseCategory;
  primaryWeights: Partial<Record<MuscleId, number>>;
  secondaryWeights: Partial<Record<MuscleId, number>>;
  stabilizerNotes: string[];
  systemicLoad: number;
}

export interface LoggedExercise {
  exerciseId: string;
  kind: ExerciseKind;
  category: ExerciseCategory;
  name: string;
  intensity: Intensity;
  primaryWeights: Partial<Record<MuscleId, number>>;
  secondaryWeights: Partial<Record<MuscleId, number>>;
  systemicLoad: number;
}

export interface WorkoutSession {
  id: string;
  performedAt: number;
  createdAt: number;
  exercises: LoggedExercise[];
  note?: string;
  schemaVersion: 3;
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
  localMultiplier: number;
}

export interface MuscleCoverageResult {
  muscleId: MuscleId;
  covered: boolean;
  ignored: boolean;
  lastCoveredAt: number | null;
}

export interface CoverageResult {
  windowDays: CoverageWindowDays;
  realNowMs: number;
  subtitle: string;
  muscles: Record<MuscleId, MuscleCoverageResult>;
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
  alternativeSuggestions: string[];
}

export interface PersistedState {
  workoutSessions: WorkoutSession[];
  lifestyleScenario: LifestyleScenario;
  ignoredCoverageMuscles: MuscleId[];
}

export interface MyoPulseBackup {
  app: 'MyoPulse';
  schemaVersion: 3;
  exportedAt: number;
  data: PersistedState;
}

export type StorageStatus = 'ok' | 'empty' | 'corrupt' | 'unavailable' | 'write_failed' | 'rollback_failed';

export interface StorageResult<T> {
  ok: boolean;
  value: T;
  status: StorageStatus;
  persisted: boolean;
  errors: string[];
}

// 阶段 2 页面兼容类型；不读写 v2.2 存储，也不参与 v2.3 领域引擎。
export type LegacyMuscleId = Exclude<MuscleId, 'side_delts' | 'upper_back'>;

export interface WorkoutLog {
  id: string;
  templateId: string;
  name: string;
  category: 'strength' | 'cardio' | 'single';
  intensity: Intensity;
  timestamp: number;
  muscleWeights: Partial<Record<LegacyMuscleId, number>>;
  systemicLoad: number;
}

export interface LegacyMuscleDefinition {
  id: LegacyMuscleId;
  name: string;
  category: string;
  baseRecoveryHours: number;
  view: BodyView;
}

export interface WorkoutTemplate {
  templateId: string;
  name: string;
  category: 'strength' | 'cardio';
  muscleWeights: Partial<Record<LegacyMuscleId, number>>;
  systemicLoad: number;
}

export interface LegacyMuscleSimulationResult extends Omit<MuscleSimulationResult, 'muscleId'> {
  muscleId: LegacyMuscleId;
}

export interface LegacyBodySimulationResult {
  muscles: Record<LegacyMuscleId, LegacyMuscleSimulationResult>;
  systemicFatigue: number;
  readinessScore: number;
}
