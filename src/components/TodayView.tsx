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
import { STAGE_LABELS, stageDotStyle } from './labels';
import type { MuscleStage } from '../types/myopulse';

interface TodayViewProps {
  simulation: BodySimulationResult;
  decision: TrainingDecision;
  scenario: LifestyleScenario;
  sessionCount: number;
  deltaHours: number;
  playing: boolean;
  selectedMuscle: MuscleId;
  previewPrimaryIds: MuscleId[];
  previewSecondaryIds: MuscleId[];
  onSelectMuscle: (id: MuscleId) => void;
  onRecordMuscle: (id: MuscleId) => void;
  onRecordExercise: (exerciseId: string) => void;
  onOpenRecorder: () => void;
  onScenarioChange: (scenario: LifestyleScenario) => void;
  onDeltaChange: (hours: number) => void;
  onPlayToggle: () => void;
  onBackToNow: () => void;
}

const LEGEND_STAGES: MuscleStage[] = ['fatigued', 'recovering', 'golden', 'detraining', 'untrained'];

export default function TodayView({
  simulation,
  decision,
  scenario,
  sessionCount,
  deltaHours,
  playing,
  selectedMuscle,
  previewPrimaryIds,
  previewSecondaryIds,
  onSelectMuscle,
  onRecordMuscle,
  onRecordExercise,
  onOpenRecorder,
  onScenarioChange,
  onDeltaChange,
  onPlayToggle,
  onBackToNow,
}: TodayViewProps) {
  return (
    <div className="space-y-6">
      {deltaHours > 0 && (
        <p role="status" className="fade-in text-sm text-[#A84B3F]">
          沙盘预览：+{deltaHours} 小时后的推演状态
        </p>
      )}

      <DecisionBanner
        decision={decision}
        simulation={simulation}
        scenario={scenario}
        sessionCount={sessionCount}
        tween={deltaHours === 0 && !playing}
        onOpenRecorder={onOpenRecorder}
      />

      <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1.25fr_0.85fr]">
        <section aria-label="人体肌群图">
          <div className="hairline-b pb-2">
            <h2 className="text-[11px] tracking-[0.12em] t3">全身肌群状态（14 肌群）</h2>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] t2" aria-label="五态图例">
              {LEGEND_STAGES.map((stage) => (
                <span key={stage} className="flex items-center gap-1">
                  <span className="h-[6px] w-[6px] rounded-full" style={stageDotStyle(stage)} aria-hidden="true" />
                  {STAGE_LABELS[stage]}
                </span>
              ))}
              <span className="flex items-center gap-1">
                <span className="flex h-[10px] w-[10px] items-center justify-center rounded-full bg-[#7F1D1D] text-[7px] font-bold text-[#FECACA]" aria-hidden="true">!</span>
                超负荷积压
              </span>
            </div>
          </div>
          <div className="mx-auto max-w-[640px] py-2">
            <BodyMapSVG
              results={simulation.muscles}
              selectedId={selectedMuscle}
              onSelect={onSelectMuscle}
              previewPrimaryIds={previewPrimaryIds}
              previewSecondaryIds={previewSecondaryIds}
            />
          </div>
          <p className="text-center text-[11px] t3">悬浮查看数值，点击或 Tab + Enter/Space 选中肌群；亮蓝实线 = 主练预览，赭黄虚线 = 协同预览</p>
        </section>

        <div className="space-y-5">
          <RegionCards results={simulation.muscles} onRecordMuscle={onRecordMuscle} />
          <LifestylePanel
            scenario={scenario}
            localMultiplier={simulation.localMultiplier}
            onChange={onScenarioChange}
          />
          <MuscleDetailPanel
            muscleId={selectedMuscle}
            result={simulation.muscles[selectedMuscle]}
            onRecordExercise={onRecordExercise}
          />
        </div>
      </div>

      <TimeSlider
        deltaHours={deltaHours}
        playing={playing}
        onDeltaChange={onDeltaChange}
        onPlayToggle={onPlayToggle}
        onBackToNow={onBackToNow}
      />
    </div>
  );
}