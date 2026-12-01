import { AlertOctagon, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { MUSCLE_BY_ID } from '../data/muscles';
import { useCountUp } from '../lib/useCountUp';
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
  /** 真实（或演示）记录条数；0 时横幅显式声明"默认假设推演"，避免空态被读成实测结论。 */
  sessionCount: number;
  /** 离散变化（保存/删除）才做 count-up；推演播放/拖尺中直接落值避免拖影。 */
  tween: boolean;
  onOpenRecorder: () => void;
}

const LEVEL_STYLES = {
  red: { num: 'text-[#A84B3F]', icon: 'text-[#A84B3F]', Icon: AlertOctagon },
  yellow: { num: 'text-[#B07A2E]', icon: 'text-[#B07A2E]', Icon: AlertTriangle },
  green: { num: 'text-[#5C6F5D]', icon: 'text-[#5C6F5D]', Icon: CheckCircle2 },
} as const;

/** 主决策横幅：大衬线准备度 + 编辑式结论；红灯只解释风险，不推荐任何替代训练。 */
export default function DecisionBanner({ decision, simulation, scenario, sessionCount, tween, onOpenRecorder }: DecisionBannerProps) {
  const style = LEVEL_STYLES[decision.level];
  const sleepGateTriggered = scenario.sleepHours < 5.5;
  const isEmpty = sessionCount === 0;
  const shownScore = useCountUp(simulation.readinessScore, tween);

  return (
    <section aria-label="今日训练决策" className="hairline-b pb-6">
      <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
        <div className="shrink-0">
          <span className={`serif block text-[96px] leading-[0.9] tracking-[-3px] ${style.num}`}>
            {shownScore}
          </span>
          <span className={`relative mt-2 block h-px w-full bg-line ${style.num}`} aria-hidden="true">
            <span
              className="absolute inset-0 origin-left bg-current"
              style={{ transform: `scaleX(${shownScore / 100})`, transition: 'transform 300ms var(--ease-out)' }}
            />
          </span>
          <span className="mt-1.5 block text-[11px] tracking-[0.12em] t3">系统训练准备度</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className={`flex items-center gap-2 text-sm font-semibold ${style.icon}`}>
            <style.Icon size={18} aria-hidden="true" />
            {DECISION_LABELS[decision.level]}
          </p>
          <h2 className="serif mt-1.5 text-[34px] leading-[1.2] tracking-[-0.5px] t1">{decision.title}</h2>
          <p className="mt-2 max-w-[62ch] text-[13px] leading-[1.8] t2">{decision.recommendation}</p>
          {isEmpty && (
            <p className="mt-2 text-xs leading-relaxed t2">
              尚无训练记录 · 以上为默认假设推演，录入第一次训练后开始真实恢复重放。
            </p>
          )}
          {sleepGateTriggered && (
            <p className="mt-2 text-xs leading-relaxed text-[#8A5E1F]">
              睡眠硬门槛已触发：当前情景睡眠 {scenario.sleepHours.toFixed(1)}h &lt; 5.5h，无论肌群状态如何均不建议高强度训练。
            </p>
          )}
          <p className="mt-2 text-[11px] t3">可训练肌群 {decision.trainableMuscles.length} / 14</p>
          {isEmpty && (
            <button type="button" onClick={onOpenRecorder} className="btn-primary mt-3 text-xs">
              记录第一次训练
            </button>
          )}
        </div>
      </div>

      {!isEmpty && decision.level === 'green' && decision.recommendedMuscles.length > 0 && (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line/70 pt-3">
          <span className="text-xs t3">优先参考：</span>
          {decision.recommendedMuscles.slice(0, 6).map((id) => (
            <span key={id} className="text-xs t1">
              {MUSCLE_BY_ID[id].name}
              {simulation.muscles[id].stage === 'golden' && (
                <span className="ml-1 text-[#5C6F5D]">· {STAGE_LABELS.golden}</span>
              )}
            </span>
          ))}
        </div>
      )}

      {decision.synergyRisks.length > 0 && (
        <div aria-label="协同肌警示" className="mt-4 border-t border-line/70 pt-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold t1">
            <ShieldAlert size={14} className="text-[#B07A2E]" aria-hidden="true" />
            协同肌警示（独立于主决策）
          </p>
          <ul className="mt-2 space-y-1.5">
            {decision.synergyRisks.map((risk) => (
              <li key={`${risk.pattern}-${risk.primaryMuscle}`} className="text-xs leading-relaxed t2">
                <span className="font-medium t1">{risk.message}</span>
                <span>
                  （{MUSCLE_BY_ID[risk.primaryMuscle].name}已就绪，但{risk.fatiguedMuscles.map((id) => MUSCLE_BY_ID[id].name).join('、')}仍疲劳）
                </span>
              </li>
            ))}
          </ul>
          {decision.level !== 'red' && (
            <p className="mt-2 text-[11px] leading-relaxed t3">
              可考虑固定器械或孤立动作、顺延协同肌恢复时间，并结合热身与主观状态判断。
            </p>
          )}
        </div>
      )}
    </section>
  );
}