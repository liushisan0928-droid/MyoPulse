import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { calculateCoverage } from '../engine/coverage';
import { MUSCLES } from '../data/muscles';
import type { CoverageWindowDays, MuscleId, WorkoutSession } from '../types/myopulse';

interface CoverageMatrixProps {
  sessions: WorkoutSession[];
  realNowMs: number;
  ignored: MuscleId[];
  onToggleIgnored: (muscleId: MuscleId) => void;
}

const WINDOWS: CoverageWindowDays[] = [7, 14, 30];

/** 紧凑 14 肌群训练覆盖矩阵：中性陈述，不构成漏练判定，绝不生成补练任务。 */
export default function CoverageMatrix({ sessions, realNowMs, ignored, onToggleIgnored }: CoverageMatrixProps) {
  const [windowDays, setWindowDays] = useState<CoverageWindowDays>(14);
  const coverage = calculateCoverage(sessions, realNowMs, windowDays, ignored);

  return (
    <section aria-label="训练覆盖矩阵" className="panel p-4">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold text-slate-200">训练覆盖</h2>
        <div className="ml-auto flex items-center gap-1" role="group" aria-label="回顾窗口">
          {WINDOWS.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={windowDays === days}
              onClick={() => setWindowDays(days)}
              className={`rounded-md px-2 py-1 text-[11px] ${
                windowDays === days
                  ? 'bg-emerald-500/15 font-medium text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {days} 天
            </button>
          ))}
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{coverage.subtitle}</p>

      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
        {MUSCLES.map(({ id, name }) => {
          const result = coverage.muscles[id];
          const badge = result.ignored ? '暂不关注' : result.covered ? '已覆盖' : '无记录';
          return (
            <li key={id} className="flex items-center gap-1.5 border-b border-line/40 py-1.5">
              <span className="min-w-0 flex-1 truncate text-xs text-slate-300">{name}</span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                result.ignored
                  ? 'bg-slate-700/40 text-slate-500'
                  : result.covered
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-slate-700/30 text-slate-400'
              }`}
              >
                {badge}
              </span>
              <button
                type="button"
                aria-pressed={result.ignored}
                aria-label={`${name} ${result.ignored ? '恢复关注' : '暂不关注'}`}
                title={result.ignored ? '恢复关注' : '暂不关注'}
                onClick={() => onToggleIgnored(id)}
                className={`shrink-0 rounded p-1 ${result.ignored ? 'text-slate-600 hover:text-slate-300' : 'text-slate-500 hover:text-slate-200'}`}
              >
                {result.ignored ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}