import { useState } from 'react';
import { Search } from 'lucide-react';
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

interface ReferenceGroup {
  topic: string;
  refs: string[];
}

const REFERENCE_GROUPS: ReferenceGroup[] = [
  {
    topic: '肌群恢复周期（大肌群 48–72h / 小肌群 24–48h）',
    refs: [
      'ACSM (2009). Progression Models in Resistance Training for Healthy Adults. Medicine & Science in Sports & Exercise.',
      'Haff & Triplett (2016). Essentials of Strength Training and Conditioning (4th ed.). NSCA / Human Kinetics.',
    ],
  },
  {
    topic: '健身-疲劳双轨与超量恢复估算框架',
    refs: [
      'Banister et al. (1975). A systems model of training for athletic performance. Australian Journal of Sports Medicine.',
    ],
  },
  {
    topic: '有氧（跑步/爬楼等下肢冲击）对力量恢复的干扰效应',
    refs: [
      'Wilson et al. (2012). Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. Journal of Strength and Conditioning Research.',
    ],
  },
  {
    topic: '动作生物力学与协同肌区分（如深蹲对股四/臀大肌刺激高而腘绳肌参与低）',
    refs: [
      'Kubo et al. (2019). Effects of squat training with different depths on lower limb muscle volumes. European Journal of Applied Physiology.',
    ],
  },
  {
    topic: '睡眠限制降低肌原纤维蛋白合成速率（MyoPS）',
    refs: [
      'Saner et al. (2020). The effect of sleep restriction, with or without high-intensity interval exercise, on myofibrillar protein synthesis in healthy young men. The Journal of Physiology.',
    ],
  },
  {
    topic: '热量缺口抑制运动后肌肉蛋白合成（MPS）',
    refs: [
      'Pasiakos et al. (2010). Acute energy deprivation affects skeletal muscle protein synthesis and associated intracellular signaling proteins in physically active adults. The Journal of Nutrition.',
    ],
  },
  {
    topic: '蛋白质摄入与抗阻恢复拐点（约 1.6 g/kg/天）',
    refs: [
      'Morton et al. (2018). A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. British Journal of Sports Medicine.',
    ],
  },
];

/** 模型与依据：实时数值、恢复倍率、67 条动作权重透明查阅 + 运动科学依据与工程边界。 */
export default function ModelView({ simulation, scenario }: ModelViewProps) {
  const factors = getRecoveryFactors(scenario);
  const [librarySearch, setLibrarySearch] = useState('');

  const keyword = librarySearch.trim().toLowerCase();
  const filteredExercises = EXERCISES.filter((exercise) => {
    if (!keyword) return true;
    const muscleNames = [...Object.keys(exercise.primaryWeights), ...Object.keys(exercise.secondaryWeights)]
      .map((id) => MUSCLE_BY_ID[id as MuscleId].name);
    return (
      exercise.name.toLowerCase().includes(keyword)
      || exercise.aliases.some((alias) => alias.toLowerCase().includes(keyword))
      || muscleNames.some((name) => name.includes(keyword))
    );
  });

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
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-200">动作库权重（{EXERCISES.length} 条，只读）</h2>
          <div className="relative ml-auto w-full sm:w-64">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={librarySearch}
              onChange={(event) => setLibrarySearch(event.target.value)}
              placeholder="搜索动作、别名或肌群"
              aria-label="搜索动作库"
              className="w-full rounded-lg border border-line bg-ink/60 py-1.5 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-600"
            />
          </div>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          61 个具体动作 + 6 个大区域粗估模板。权重为工程启发式校准参数，表达相对关系，不是肌电实测值。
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
              {filteredExercises.map((exercise) => (
                <tr key={exercise.exerciseId} className="border-b border-line/50 text-slate-300">
                  <td className="py-1.5 pr-3">{exercise.name}</td>
                  <td className="py-1.5 pr-3">{exercise.kind === 'generic_template' ? '粗估模板' : '具体动作'}</td>
                  <td className="py-1.5 pr-3">{exercise.category === 'cardio' ? '有氧' : '力量'}</td>
                  <td className="py-1.5 pr-3">{weightText(exercise.primaryWeights)}</td>
                  <td className="py-1.5 pr-3">{weightText(exercise.secondaryWeights)}</td>
                  <td className="py-1.5 font-mono">{exercise.systemicLoad}</td>
                </tr>
              ))}
              {filteredExercises.length === 0 && (
                <tr><td colSpan={6} className="py-4 text-center text-slate-500">没有匹配的动作。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="运动科学依据" className="panel p-4">
        <h2 className="text-sm font-semibold text-slate-200">运动科学依据（按模型模块对应）</h2>
        <div className="mt-3 space-y-3">
          {REFERENCE_GROUPS.map((group) => (
            <div key={group.topic} className="rounded-lg border border-line bg-ink/40 p-3">
              <p className="text-xs font-medium text-slate-200">{group.topic}</p>
              <ul className="mt-1.5 space-y-1">
                {group.refs.map((ref) => (
                  <li key={ref} className="text-[11px] leading-relaxed text-slate-400">{ref}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="工程量化边界声明" className="panel p-4">
        <h2 className="text-sm font-semibold text-slate-200">工程量化边界声明</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-400">
          <li>上述文献提供生理机制、变量选择与影响方向依据。</li>
          <li>单动作权重、基础恢复小时数 T_base、同次训练边际递减系数（100% / 45% / 20%）与覆盖门槛属于将定性规律转化为可交互沙盘的启发式工程校准参数，不代表肌电实测值或个体临床预测。</li>
          <li>组数、次数、RIR、负重及个体训练年限尚未纳入精细建模；DOMS、力量表现与组织修复并不同步，请始终结合热身反馈与主观疲劳度（RPE）综合决策。</li>
        </ul>
      </section>
    </div>
  );
}