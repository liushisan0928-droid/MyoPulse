import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { calculateCoverage } from '../engine/coverage';
import { MUSCLES } from '../data/muscles';
import { useSlideIndicator } from '../lib/useSlideIndicator';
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
  const { containerRef, indicatorStyle } = useSlideIndicator<HTMLDivElement>(windowDays);
  const coverage = calculateCoverage(sessions, realNowMs, windowDays, ignored);

  return (
    <section aria-label="训练覆盖矩阵">
      <div className="hairline-ink-b flex items-center gap-2 pb-2">
        <h2 className="serif text-[24px] t1">训练覆盖</h2>
        <div ref={containerRef} className="relative ml-auto flex items-center gap-1" role="group" aria-label="回顾窗口">
          <span aria-hidden="true" className="slide-indicator absolute inset-y-0 left-0 rounded-full bg-[#202020]" style={indicatorStyle} />
          {WINDOWS.map((days) => (
            <button
              key={days}
              type="button"
              data-active={windowDays === days}
              aria-pressed={windowDays === days}
              onClick={() => setWindowDays(days)}
              className={`relative rounded-full px-2 py-0.5 text-[11px] transition-colors ${
                windowDays === days ? 'text-[#fbf9f6]' : 't3 hover:t1'
              }`}
            >
              {days} 天
            </button>
          ))}
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed t3">{coverage.subtitle}</p>

      <ul className="mt-2 grid grid-cols-2 gap-x-4">
        {MUSCLES.map(({ id, name }) => {
          const result = coverage.muscles[id];
          const badge = result.ignored ? '暂不关注' : result.covered ? '已覆盖' : '无记录';
          return (
            <li key={id} className="hairline-soft-b flex items-center gap-1.5 py-1.5">
              <span className="min-w-0 flex-1 truncate text-xs t1">{name}</span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                result.ignored
                  ? 'bg-[#e5e2db] text-[#55544F]'
                  : result.covered
                    ? 'bg-[#5C6F5D]/10 text-[#4E6350]'
                    : 'bg-[#efede8] t2'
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
                className={`shrink-0 rounded p-1.5 ${result.ignored ? 'text-[#b9b4a9] hover:t1' : 't3 hover:t1'}`}
              >
                {result.ignored ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}