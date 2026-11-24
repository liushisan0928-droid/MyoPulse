import type {
  BodySimulationResult,
  LifestyleScenario,
  MuscleId,
  TrainingDecision,
} from '../types/myopulse';
import BodyMapSVG from './BodyMapSVG';
import DecisionBanner from './DecisionBanner';
import LifestylePanel from './LifestylePanel';
import MuscleDetailPanel from './MuscleDetailPanel';
import RegionCards from './RegionCards';
import TimeSlider from './TimeSlider';
import { STAGE_DOT_COLORS, STAGE_LABELS } from './labels';
import type { MuscleStage } from '../types/myopulse';

interface TodayViewProps {
  simulation: BodySimulationResult;
  decision: TrainingDecision;
  scenario: LifestyleScenario;
  deltaHours: number;
  playing: boolean;
  selectedMuscle: MuscleId;
  previewPrimaryIds: MuscleId[];
  previewSecondaryIds: MuscleId[];
  onSelectMuscle: (id: MuscleId) => void;
  onRecordMuscle: (id: MuscleId) => void;
  onRecordExercise: (exerciseId: string) => void;
  onScenarioChange: (scenario: LifestyleScenario) => void;
  onDeltaChange: (hours: number) => void;
  onPlayToggle: () => void;
  onBackToNow: () => void;
}

const LEGEND_STAGES: MuscleStage[] = ['untrained', 'fatigued', 'recovering', 'golden', 'detraining'];

export default function TodayView({
  simulation,
  decision,
  scenario,
  deltaHours,
  playing,
  selectedMuscle,
  previewPrimaryIds,
  previewSecondaryIds,
  onSelectMuscle,
  onRecordMuscle,
  onRecordExercise,
  onScenarioChange,
  onDeltaChange,
  onPlayToggle,
  onBackToNow,
}: TodayViewProps) {
  return (
    <div className="space-y-4">
      {deltaHours > 0 && (
        <p role="status" className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-sm text-sky-200">
          沙盘预览：+{deltaHours} 小时后的推演状态
        </p>
      )}

      <DecisionBanner decision={decision} simulation={simulation} scenario={scenario} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <RegionCards results={simulation.muscles} onRecordMuscle={onRecordMuscle} />

          <section aria-label="人体肌群图" className="panel p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 className="text-sm font-semibold text-slate-200">全身肌群状态（14 肌群）</h2>
              <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] text-slate-400" aria-label="五态图例">
                {LEGEND_STAGES.map((stage) => (
                  <span key={stage} className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_DOT_COLORS[stage] }} aria-hidden="true" />
                    {STAGE_LABELS[stage]}
                  </span>
                ))}
                <span className="flex items-center gap-1">
                  <span className="flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[#7F1D1D] text-[7px] font-bold text-[#FECACA]" aria-hidden="true">!</span>
                  超负荷积压
                </span>
              </div>
            </div>
            <div className="mx-auto mt-2 max-w-[640px] rounded-lg border border-line/60 bg-ink/30">
              <BodyMapSVG
                results={simulation.muscles}
                selectedId={selectedMuscle}
                onSelect={onSelectMuscle}
                previewPrimaryIds={previewPrimaryIds}
                previewSecondaryIds={previewSecondaryIds}
              />
            </div>
            <p className="mt-1 text-center text-[11px] text-slate-600">悬浮查看数值，点击或 Tab + Enter/Space 选中肌群查看详情</p>
          </section>

          <MuscleDetailPanel
            muscleId={selectedMuscle}
            result={simulation.muscles[selectedMuscle]}
            onRecordExercise={onRecordExercise}
          />

          <TimeSlider
            deltaHours={deltaHours}
            playing={playing}
            onDeltaChange={onDeltaChange}
            onPlayToggle={onPlayToggle}
            onBackToNow={onBackToNow}
          />
        </div>

        <LifestylePanel
          scenario={scenario}
          localMultiplier={simulation.localMultiplier}
          onChange={onScenarioChange}
        />
      </div>
    </div>
  );
}