import { AlertOctagon, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { MUSCLE_BY_ID } from '../data/muscles';
import type {
  BodySimulationResult,
  LifestyleScenario,
  TrainingDecision,
} from '../types/myopulse';
import { DECISION_LABELS, STAGE_LABELS } from './labels';

interface DecisionBannerProps {
  decision: TrainingDecision;
  simulation: BodySimulationResult;
  scenario: LifestyleScenario;
}

const LEVEL_STYLES = {
  red: {
    box: 'border-red-500/40 bg-red-500/[0.08]',
    icon: 'text-red-400',
    label: 'text-red-300',
    Icon: AlertOctagon,
  },
  yellow: {
    box: 'border-amber-500/40 bg-amber-500/[0.08]',
    icon: 'text-amber-400',
    label: 'text-amber-300',
    Icon: AlertTriangle,
  },
  green: {
    box: 'border-emerald-500/40 bg-emerald-500/[0.08]',
    icon: 'text-emerald-400',
    label: 'text-emerald-300',
    Icon: CheckCircle2,
  },
} as const;

/** 主决策横幅：红/黄/绿 + 睡眠硬门槛；红灯只解释风险，不推荐任何替代训练。 */
export default function DecisionBanner({ decision, simulation, scenario }: DecisionBannerProps) {
  const style = LEVEL_STYLES[decision.level];
  const sleepGateTriggered = scenario.sleepHours < 5.5;

  return (
    <section aria-label="今日训练决策" className={`rounded-xl border p-4 sm:p-5 ${style.box}`}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <span className={`flex items-center gap-2 text-sm font-semibold ${style.label}`}>
          <style.Icon size={20} aria-hidden="true" />
          {DECISION_LABELS[decision.level]}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-100">{decision.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">{decision.recommendation}</p>
          {sleepGateTriggered && (
            <p className="mt-1.5 text-xs text-amber-300">
              睡眠硬门槛已触发：当前情景睡眠 {scenario.sleepHours.toFixed(1)}h &lt; 5.5h，无论肌群状态如何均不建议高强度训练。
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] text-slate-500">系统训练准备度</p>
          <p className="font-mono text-2xl font-semibold text-slate-100">{simulation.readinessScore}</p>
          <p className="text-[10px] text-slate-500">可训练肌群 {decision.trainableMuscles.length} / 14</p>
        </div>
      </div>

      {decision.level === 'green' && decision.recommendedMuscles.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-3">
          <span className="text-xs text-slate-400">优先参考：</span>
          {decision.recommendedMuscles.slice(0, 6).map((id) => (
            <span key={id} className="rounded border border-line bg-ink/50 px-2 py-0.5 text-xs text-slate-200">
              {MUSCLE_BY_ID[id].name}
              {simulation.muscles[id].stage === 'golden' && (
                <span className="ml-1 text-emerald-400">· {STAGE_LABELS.golden}</span>
              )}
            </span>
          ))}
        </div>
      )}

      {decision.synergyRisks.length > 0 && (
        <div aria-label="协同肌警示" className="mt-3 rounded-lg border border-line bg-ink/40 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <ShieldAlert size={14} className="text-amber-400" aria-hidden="true" />
            协同肌警示（独立于主决策）
          </p>
          <ul className="mt-2 space-y-1.5">
            {decision.synergyRisks.map((risk) => (
              <li key={`${risk.pattern}-${risk.primaryMuscle}`} className="text-xs leading-relaxed text-slate-300">
                <span className="font-medium text-slate-100">{risk.message}</span>
                <span className="text-slate-400">
                  （{MUSCLE_BY_ID[risk.primaryMuscle].name}已就绪，但{risk.fatiguedMuscles.map((id) => MUSCLE_BY_ID[id].name).join('、')}仍疲劳）
                </span>
              </li>
            ))}
          </ul>
          {decision.level !== 'red' && (
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              可考虑固定器械或孤立动作、顺延协同肌恢复时间，并结合热身与主观状态判断。
            </p>
          )}
        </div>
      )}
    </section>
  );
}