import type { CSSProperties } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { MAX_DELTA_HOURS } from '../lib/previewClock';

interface TimeSliderProps {
  deltaHours: number;
  playing: boolean;
  onDeltaChange: (hours: number) => void;
  onPlayToggle: () => void;
  onBackToNow: () => void;
}

/** 刻度按真实比例绝对定位（12/24/48/72h → 16.7/33.3/66.7/100%），不再用 justify-between 错位排布。 */
const TICKS = [
  { hours: 0, label: '现在' },
  { hours: 12, label: '+12h' },
  { hours: 24, label: '+24h' },
  { hours: 48, label: '+48h' },
  { hours: 72, label: '+72h' },
];

/** 72 小时推演尺：0~72h、步长 1h、80ms/步播放；不修改原始记录与历史覆盖。 */
export default function TimeSlider({ deltaHours, playing, onDeltaChange, onPlayToggle, onBackToNow }: TimeSliderProps) {
  return (
    <section aria-label="72 小时推演" className="hairline-t pt-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-[13px] font-medium t1">72 小时推演</h2>
        <span className="mono text-sm t1" aria-live="polite">
          {deltaHours === 0 ? '现在' : `+${deltaHours}h`}
        </span>
        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onPlayToggle}
            aria-label={playing ? '暂停推演' : '播放推演'}
            className="flex items-center gap-1 text-[11px] t2 underline underline-offset-[3px] hover:t1"
          >
            {playing ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
            {playing ? '暂停' : '播放'}
          </button>
          <button
            type="button"
            onClick={onBackToNow}
            className="flex items-center gap-1 text-[11px] t2 underline underline-offset-[3px] hover:t1"
          >
            <RotateCcw size={12} aria-hidden="true" />
            回到现在
          </button>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={MAX_DELTA_HOURS}
        step={1}
        value={deltaHours}
        onChange={(event) => onDeltaChange(Number(event.target.value))}
        aria-label="推演小时数"
        className="range-ink mt-3 w-full"
        style={{ '--p': `${(deltaHours / MAX_DELTA_HOURS) * 100}%` } as CSSProperties}
      />
      <div className="mono relative mt-1 h-6 text-[11px] t3">
        {TICKS.map(({ hours, label }) => (
          <span
            key={hours}
            className={`absolute top-0 flex flex-col ${
              hours === 0 ? 'items-start' : hours === MAX_DELTA_HOURS ? 'items-end' : 'items-center'
            }`}
            style={{
              left: `${(hours / MAX_DELTA_HOURS) * 100}%`,
              transform: hours === 0 ? 'none' : hours === MAX_DELTA_HOURS ? 'translateX(-100%)' : 'translateX(-50%)',
            }}
          >
            <span className="h-1 w-px bg-line" aria-hidden="true" />
            <span className="mt-0.5">{label}</span>
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed t3">
        推演只改变预览目标时刻，不修改原始训练记录，也不影响历史训练覆盖回顾。
      </p>
    </section>
  );
}