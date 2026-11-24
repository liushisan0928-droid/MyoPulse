import { FlaskConical, LogOut, RotateCcw } from 'lucide-react';
import { DEMO_SCENARIO_LABELS, type DemoState } from '../state/appState';

interface DemoBannerProps {
  demo: DemoState;
  onExit: () => void;
  onReset: () => void;
}

/** 演示模式常驻横幅：演示数据仅存在内存，不写入真实存储。 */
export default function DemoBanner({ demo, onExit, onReset }: DemoBannerProps) {
  return (
    <div role="status" className="border-b border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs text-sky-200 sm:px-6">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="flex items-center gap-1.5 font-semibold">
          <FlaskConical size={14} aria-hidden="true" />
          演示模式
        </span>
        <span className="text-sky-300/80">{DEMO_SCENARIO_LABELS[demo.scenarioId]} · 数据仅保存在内存，不会写入真实记录</span>
        <span className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 rounded border border-sky-500/40 px-2 py-1 hover:bg-sky-500/15"
          >
            <RotateCcw size={12} aria-hidden="true" />
            重置演示
          </button>
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1 rounded border border-sky-500/40 px-2 py-1 hover:bg-sky-500/15"
          >
            <LogOut size={12} aria-hidden="true" />
            退出演示
          </button>
        </span>
      </div>
    </div>
  );
}