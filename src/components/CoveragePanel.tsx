import { useState } from 'react';
import { calculateCoverage } from '../engine/coverage';
import { MUSCLES } from '../data/muscles';
import type { CoverageWindowDays, MuscleId, WorkoutSession } from '../types/myopulse';
import { formatDate } from './labels';

interface CoveragePanelProps {
  sessions: WorkoutSession[];
  realNowMs: number;
  ignored: MuscleId[];
  onToggleIgnored: (muscleId: MuscleId) => void;
}

const WINDOWS: CoverageWindowDays[] = [7, 14, 30];

/** 中性训练覆盖回顾：只陈述记录事实，不构成漏练或失衡判定，绝不生成补练任务。 */
export default function CoveragePanel({ sessions, realNowMs, ignored, onToggleIgnored }: CoveragePanelProps) {
  const [windowDays, setWindowDays] = useState<CoverageWindowDays>(14);
  const coverage = calculateCoverage(sessions, realNowMs, windowDays, ignored);

  return (
    <section aria-label="训练覆盖回顾" className="panel p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-sm font-semibold text-slate-200">训练覆盖回顾</h2>
        <div className="flex items-center gap-1" role="group" aria-label="回顾窗口">
          {WINDOWS.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={windowDays === days}
              onClick={() => setWindowDays(days)}
              className={`rounded-lg border px-2.5 py-1 text-xs ${
                windowDays === days
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                  : 'border-line text-slate-400 hover:border-slate-600'
              }`}
            >
              {days} 天
            </button>
          ))}
        </div>
        <span className="text-[10px] text-slate-600">按真实当前时间计算，不受 72 小时滑块影响</span>
      </div>

      <p className="mt-2 rounded-lg border border-line bg-ink/40 px-3 py-2 text-[11px] leading-relaxed text-slate-400">
        {coverage.subtitle}
      </p>

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {MUSCLES.map(({ id, name }) => {
          const result = coverage.muscles[id];
          const label = result.ignored
            ? '已暂不关注'
            : result.covered
              ? '近期已记录'
              : `近 ${windowDays} 天无记录`;
          return (
            <li key={id} className="rounded-lg border border-line bg-ink/40 p-2.5">
              <p className="text-xs font-medium text-slate-200">{name}</p>
              <p className={`mt-1 text-[11px] ${
                result.ignored ? 'text-slate-500' : result.covered ? 'text-emerald-300' : 'text-slate-400'
              }`}
              >
                {label}
              </p>
              {result.covered && !result.ignored && result.lastCoveredAt !== null && (
                <p className="mt-0.5 text-[10px] text-slate-600">最近 {formatDate(result.lastCoveredAt)}</p>
              )}
              <button
                type="button"
                aria-pressed={result.ignored}
                onClick={() => onToggleIgnored(id)}
                className="mt-1.5 rounded border border-line px-1.5 py-0.5 text-[10px] text-slate-500 hover:border-slate-600 hover:text-slate-300"
              >
                {result.ignored ? '恢复关注' : '暂不关注'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}