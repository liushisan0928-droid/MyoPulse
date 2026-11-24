import { Pause, Play, RotateCcw } from 'lucide-react';
import { MAX_DELTA_HOURS } from '../lib/previewClock';

interface TimeSliderProps {
  deltaHours: number;
  playing: boolean;
  onDeltaChange: (hours: number) => void;
  onPlayToggle: () => void;
  onBackToNow: () => void;
}

/** 72 小时推演滑块：0~72h、步长 1h、80ms/步播放；不修改原始记录与历史覆盖。 */
export default function TimeSlider({ deltaHours, playing, onDeltaChange, onPlayToggle, onBackToNow }: TimeSliderProps) {
  return (
    <section aria-label="72 小时推演" className="panel p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-sm font-semibold text-slate-200">72 小时推演</h2>
        <span className="font-mono text-sm text-slate-300" aria-live="polite">
          {deltaHours === 0 ? '现在' : `+${deltaHours}h`}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onPlayToggle}
            aria-label={playing ? '暂停推演' : '播放推演'}
            className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-slate-200 hover:border-slate-600"
          >
            {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            {playing ? '暂停' : '播放'}
          </button>
          <button
            type="button"
            onClick={onBackToNow}
            className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-slate-200 hover:border-slate-600"
          >
            <RotateCcw size={13} aria-hidden="true" />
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
        className="mt-3 w-full accent-emerald-400"
      />
      <div className="mt-1 flex justify-between text-[10px] text-slate-600">
        <span>现在</span>
        <span>+24h</span>
        <span>+48h</span>
        <span>+72h</span>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        推演只改变预览目标时刻，不修改原始训练记录，也不影响历史训练覆盖回顾。
      </p>
    </section>
  );
}