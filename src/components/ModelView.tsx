import { EXERCISES } from '../data/exercises';
import { MUSCLES, MUSCLE_BY_ID } from '../data/muscles';
import { getRecoveryFactors, getSleepFactor } from '../engine/simulator';
import type { BodySimulationResult, LifestyleScenario, MuscleId } from '../types/myopulse';
import { STAGE_LABELS, STAGE_TEXT_COLORS } from './labels';

interface ModelViewProps {
  simulation: BodySimulationResult;
  scenario: LifestyleScenario;
}

function weightText(weights: Partial<Record<MuscleId, number>>): string {
  const entries = Object.entries(weights).filter(([, weight]) => weight > 0);
  if (entries.length === 0) return '无';
  return entries.map(([id, weight]) => `${MUSCLE_BY_ID[id as MuscleId].name} ${weight.toFixed(2)}`).join('、');
}

/** 模型细节：实时数值、恢复倍率、动作库权重透明查阅 + 变量影响方向与启发式边界声明。 */
export default function ModelView({ simulation, scenario }: ModelViewProps) {
  const factors = getRecoveryFactors(scenario);

  return (
    <div className="space-y-4">
      <section aria-label="肌群实时数值表" className="panel p-4">
        <h2 className="text-sm font-semibold text-slate-200">14 肌群实时数值</h2>
        <p className="mt-1 text-[11px] text-slate-500">
          原始疲劳中间计算不舍入，仅展示时舍入；展示疲劳封顶 100，原始疲劳封顶 150（超负荷积压保留在原始值中）。
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-line text-[11px] text-slate-500">
                <th className="py-2 pr-3 font-medium">肌群</th>
                <th className="py-2 pr-3 font-medium">原始疲劳</th>
                <th className="py-2 pr-3 font-medium">展示疲劳</th>
                <th className="py-2 pr-3 font-medium">超负荷</th>
                <th className="py-2 pr-3 font-medium">五态</th>
                <th className="py-2 pr-3 font-medium">距可训练</th>
                <th className="py-2 pr-3 font-medium">完全恢复</th>
                <th className="py-2 font-medium">距上次有效刺激</th>
              </tr>
            </thead>
            <tbody>
              {MUSCLES.map(({ id, name }) => {
                const result = simulation.muscles[id];
                return (
                  <tr key={id} className="border-b border-line/50 text-slate-300">
                    <td className="py-1.5 pr-3">{name}</td>
                    <td className="py-1.5 pr-3 font-mono">{result.rawFatigue.toFixed(2)}</td>
                    <td className="py-1.5 pr-3 font-mono">{result.displayFatigue}</td>
                    <td className="py-1.5 pr-3">{result.isOverloaded ? <span className="text-red-300">超负荷积压</span> : '—'}</td>
                    <td className={`py-1.5 pr-3 ${STAGE_TEXT_COLORS[result.stage]}`}>{STAGE_LABELS[result.stage]}</td>
                    <td className="py-1.5 pr-3 font-mono">{result.hoursToTrainable === 0 ? '已就绪' : `${result.hoursToTrainable}h`}</td>
                    <td className="py-1.5 pr-3 font-mono">{result.hoursToFullRecovery === 0 ? '已完成' : `${result.hoursToFullRecovery}h`}</td>
                    <td className="py-1.5 font-mono">{result.hoursSinceTrained === null ? '—' : `${result.hoursSinceTrained.toFixed(1)}h`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="当前恢复倍率" className="panel p-4">
        <h2 className="text-sm font-semibold text-slate-200">当前系统参数</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: '局部恢复倍率 M_local', value: simulation.localMultiplier.toFixed(2) },
            { label: '睡眠系数 F_sleep', value: getSleepFactor(scenario.sleepHours).toFixed(2) },
            { label: '系统恢复速率 /h', value: factors.systemicRecoveryRate.toFixed(2) },
            { label: '睡眠硬惩罚', value: String(factors.sleepPenalty) },
            { label: '系统疲劳', value: simulation.systemicFatigue.toFixed(2) },
            { label: '系统准备度', value: String(simulation.readinessScore) },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-line bg-ink/40 p-2.5">
              <p className="text-[10px] text-slate-500">{item.label}</p>
              <p className="mt-1 font-mono text-sm text-slate-100">{item.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          M_local = clamp(F_sleep × F_cal × F_pro, 0.55, 1.35)；T_actual = T_base ÷ M_local；系统恢复速率 = 1.8 × F_sleep × F_cal。
        </p>
      </section>

      <section aria-label="动作库权重查阅" className="panel p-4">
        <h2 className="text-sm font-semibold text-slate-200">动作库权重（31 条，只读）</h2>
        <p className="mt-1 text-[11px] text-slate-500">
          25 个具体动作 + 6 个大区域粗估模板。权重为工程启发式校准参数，表达相对关系，不是肌电实测值。
        </p>
        <div className="mt-3 max-h-[480px] overflow-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="sticky top-0 bg-panel">
              <tr className="border-b border-line text-[11px] text-slate-500">
                <th className="py-2 pr-3 font-medium">动作</th>
                <th className="py-2 pr-3 font-medium">类型</th>
                <th className="py-2 pr-3 font-medium">类别</th>
                <th className="py-2 pr-3 font-medium">主练权重</th>
                <th className="py-2 pr-3 font-medium">协同权重</th>
                <th className="py-2 font-medium">系统负荷</th>
              </tr>
            </thead>
            <tbody>
              {EXERCISES.map((exercise) => (
                <tr key={exercise.exerciseId} className="border-b border-line/50 text-slate-300">
                  <td className="py-1.5 pr-3">{exercise.name}</td>
                  <td className="py-1.5 pr-3">{exercise.kind === 'generic_template' ? '粗估模板' : '具体动作'}</td>
                  <td className="py-1.5 pr-3">{exercise.category === 'cardio' ? '有氧' : '力量'}</td>
                  <td className="py-1.5 pr-3">{weightText(exercise.primaryWeights)}</td>
                  <td className="py-1.5 pr-3">{weightText(exercise.secondaryWeights)}</td>
                  <td className="py-1.5 font-mono">{exercise.systemicLoad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="变量影响方向与模型边界" className="panel p-4">
        <h2 className="text-sm font-semibold text-slate-200">变量影响方向说明与模型边界</h2>
        <div className="mt-3 grid gap-4 text-xs leading-relaxed text-slate-400 lg:grid-cols-2">
          <div>
            <p className="font-medium text-slate-200">变量影响方向（仅方向性说明）</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>睡眠时长增加 → 局部恢复速率假设上调；持续睡眠不足 5.5h → 触发准备度硬惩罚与红灯硬门槛。</li>
              <li>热量盈余 → 恢复速率假设上调；热量缺口 → 下调。</li>
              <li>蛋白质摄入充足 → 恢复速率假设上调；偏低 → 下调。</li>
              <li>同次训练重复刺激同一肌群 → 边际递减汇总（第 1 贡献 100%、第 2 45%、第 3 及以后 20%），避免线性相加误报。</li>
              <li>系统负荷按动作贡献降序以 100% / 40% / 20% 递减汇总，随时间线性恢复。</li>
            </ul>
          </div>
          <div>
            <p className="font-medium text-slate-200">启发式模型边界声明</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>本模型是启发式情景推演工具，不是经过个体标定的生理测量工具，不提供医疗诊断，也不承诺精确预测真实恢复时间。</li>
              <li>动作权重、基础恢复小时数 T_base、边际递减系数、有效刺激与覆盖阈值均为工程启发式校准参数，不是肌电实测或临床结论。</li>
              <li>睡眠、热量、蛋白对恢复的影响方向参考一般运动科学共识；本页不提供具体文献引用，具体数值未经个体实验核验。</li>
              <li>训练覆盖回顾仅基于已录入记录：未记录不代表未训练，不构成漏练或失衡判定。</li>
              <li>组数、次数、负重、RIR、有氧配速与坡度未建模；胸上沿/下沿、股四头肌各头、腓肠肌/比目鱼肌等更细拆分不在本版范围。</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}