import { PenLine } from 'lucide-react';
import { EXERCISES } from '../data/exercises';
import { MUSCLE_BY_ID } from '../data/muscles';
import type { MuscleId, MuscleSimulationResult } from '../types/myopulse';
import { STAGE_LABELS, STAGE_TEXT_COLORS } from './labels';

interface MuscleDetailPanelProps {
  muscleId: MuscleId;
  result: MuscleSimulationResult;
  onRecordExercise: (exerciseId: string) => void;
}

/** 选中肌群详情：双倒计时 + 关联动作索引，点击动作带入快捷抽屉。 */
export default function MuscleDetailPanel({ muscleId, result, onRecordExercise }: MuscleDetailPanelProps) {
  const muscle = MUSCLE_BY_ID[muscleId];
  const related = EXERCISES
    .map((exercise) => ({
      exercise,
      primary: exercise.primaryWeights[muscleId] ?? 0,
      secondary: exercise.secondaryWeights[muscleId] ?? 0,
    }))
    .filter((item) => item.primary > 0 || item.secondary > 0)
    .sort((a, b) => (b.primary - a.primary) || (b.secondary - a.secondary));

  return (
    <section aria-label="选中肌群详情" className="hairline-t pt-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="serif text-[24px] t1">{muscle.name}</h2>
        <span className={`text-xs ${STAGE_TEXT_COLORS[result.stage]}`}>{STAGE_LABELS[result.stage]}</span>
        {result.isOverloaded && (
          <span className="text-[11px] text-[#A84B3F]">超负荷积压（原始 {result.rawFatigue.toFixed(1)}）</span>
        )}
        <span className="mono ml-auto text-xl t1">{result.displayFatigue}%</span>
      </div>

      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] t3">
        <span>距可训练 {result.hoursToTrainable === 0 ? '已就绪' : `约 ${result.hoursToTrainable}h`}</span>
        <span>完全恢复 {result.hoursToFullRecovery === 0 ? '已完成' : `约 ${result.hoursToFullRecovery}h`}</span>
        <span>
          距上次有效刺激 {result.hoursSinceTrained === null ? '无记录' : `${Math.round(result.hoursSinceTrained)}h`}
        </span>
      </div>

      <p className="mt-3 text-[11px] t3">关联动作（点击带入记录抽屉）：</p>
      <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
        {related.map(({ exercise, primary, secondary }) => (
          <li key={exercise.exerciseId}>
            <button
              type="button"
              onClick={() => onRecordExercise(exercise.exerciseId)}
              className="hairline-soft-b flex w-full items-center gap-2 py-1.5 text-left text-xs t1 hover:text-[#1B3449]"
            >
              <PenLine size={11} className="shrink-0 text-[#1B3449]" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{exercise.name}</span>
              <span className="mono shrink-0 text-[10px] t3">
                {primary > 0 ? `主练 ${primary.toFixed(2)}` : `协同 ${secondary.toFixed(2)}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}