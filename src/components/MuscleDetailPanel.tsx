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

/** 选中肌群详情：双倒计时 + 关联动作列表，点击动作带入统一记录表单。 */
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
    <section aria-label="选中肌群详情" className="panel p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold text-slate-100">{muscle.name}</h2>
        <span className={`text-xs ${STAGE_TEXT_COLORS[result.stage]}`}>{STAGE_LABELS[result.stage]}</span>
        {result.isOverloaded && (
          <span className="rounded border border-red-500/40 px-1.5 py-0.5 text-[10px] text-red-300">
            超负荷积压（原始 {result.rawFatigue.toFixed(1)}）
          </span>
        )}
        <span className="ml-auto font-mono text-lg font-semibold text-slate-100">{result.displayFatigue}%</span>
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span>距可训练 {result.hoursToTrainable === 0 ? '已就绪' : `约 ${result.hoursToTrainable}h`}</span>
        <span>完全恢复 {result.hoursToFullRecovery === 0 ? '已完成' : `约 ${result.hoursToFullRecovery}h`}</span>
        <span>
          距上次有效刺激 {result.hoursSinceTrained === null ? '无记录' : `${Math.round(result.hoursSinceTrained)}h`}
        </span>
      </div>

      <p className="mt-3 text-xs text-slate-400">关联动作（点击带入记录表单）：</p>
      <ul className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
        {related.map(({ exercise, primary, secondary }) => (
          <li key={exercise.exerciseId}>
            <button
              type="button"
              onClick={() => onRecordExercise(exercise.exerciseId)}
              className="flex w-full items-center gap-2 rounded-lg border border-line bg-ink/40 px-2.5 py-1.5 text-left text-xs text-slate-200 hover:border-emerald-500/40"
            >
              <PenLine size={11} className="shrink-0 text-emerald-400" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{exercise.name}</span>
              <span className="shrink-0 text-[10px] text-slate-500">
                {primary > 0 ? `主练 ${primary.toFixed(2)}` : `协同 ${secondary.toFixed(2)}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}