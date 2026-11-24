import type { LifestyleScenario, MuscleId, PersistedState, WorkoutSession } from '../types/myopulse';
import BackupPanel from './BackupPanel';
import CoveragePanel from './CoveragePanel';
import SessionForm, { type RecordPrefill } from './SessionForm';
import Timeline from './Timeline';

interface RecordViewProps {
  isDemo: boolean;
  nowMs: number;
  clock: () => number;
  prefill: RecordPrefill | null;
  activeSessions: WorkoutSession[];
  activeScenario: LifestyleScenario;
  activeIgnored: MuscleId[];
  liveState: PersistedState;
  onSaveSession: (session: WorkoutSession) => boolean;
  onDeleteSession: (sessionId: string) => void;
  onToggleIgnored: (muscleId: MuscleId) => void;
  onImportBackup: (json: string) => boolean;
}

export default function RecordView({
  isDemo,
  nowMs,
  clock,
  prefill,
  activeSessions,
  activeScenario,
  activeIgnored,
  liveState,
  onSaveSession,
  onDeleteSession,
  onToggleIgnored,
  onImportBackup,
}: RecordViewProps) {
  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <SessionForm
          nowMs={nowMs}
          clock={clock}
          isDemo={isDemo}
          prefill={prefill}
          activeSessions={activeSessions}
          activeScenario={activeScenario}
          onSave={onSaveSession}
        />
        <Timeline sessions={activeSessions} onDelete={onDeleteSession} />
      </div>

      <CoveragePanel
        sessions={activeSessions}
        realNowMs={nowMs}
        ignored={activeIgnored}
        onToggleIgnored={onToggleIgnored}
      />

      <BackupPanel
        isDemo={isDemo}
        liveState={liveState}
        clock={clock}
        onImport={onImportBackup}
      />
    </div>
  );
}