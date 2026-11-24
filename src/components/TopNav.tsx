import { useEffect, useRef, useState } from 'react';
import { Activity, ChevronDown, FlaskConical, Trash2 } from 'lucide-react';
import { DEMO_SCENARIO_LABELS, type AppMode } from '../state/appState';
import type { DemoScenarioId } from '../data/scenarios';

export type AppTab = 'today' | 'record' | 'model';

const TABS: { id: AppTab; label: string }[] = [
  { id: 'today', label: '今天' },
  { id: 'record', label: '训练记录' },
  { id: 'model', label: '模型细节' },
];

interface TopNavProps {
  tab: AppTab;
  mode: AppMode;
  onTabChange: (tab: AppTab) => void;
  onEnterDemo: (scenarioId: DemoScenarioId) => void;
  onClearMyData: () => void;
}

export default function TopNav({ tab, mode, onTabChange, onEnterDemo, onClearMyData }: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className="border-b border-line bg-panel/60">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
            <Activity size={18} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-base font-bold leading-tight text-white">MyoPulse</h1>
            <p className="text-[11px] leading-tight text-slate-500">肌肉恢复与训练决策沙盘</p>
          </div>
        </div>

        <nav aria-label="主导航" className="flex items-center gap-1 rounded-lg border border-line bg-ink/60 p-1">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => onTabChange(id)}
              className={`rounded-md px-3.5 py-1.5 text-sm transition ${
                tab === id
                  ? 'bg-slate-700/70 font-medium text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div ref={menuRef} className="relative ml-auto">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-ink/60 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600"
          >
            <FlaskConical size={13} aria-hidden="true" />
            示例情景 / 重置
            <ChevronDown size={13} aria-hidden="true" />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
              <div
                role="menu"
                className="absolute right-0 z-50 mt-1.5 w-64 rounded-lg border border-line bg-panel py-1.5 shadow-2xl"
              >
                <p className="px-3 pb-1 pt-1 text-[10px] text-slate-500">载入示例情景（演示模式，不影响真实数据）</p>
                {(Object.keys(DEMO_SCENARIO_LABELS) as DemoScenarioId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); onEnterDemo(id); }}
                    className="block w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800/70"
                  >
                    {DEMO_SCENARIO_LABELS[id]}
                    {mode === 'demo' && <span className="ml-1 text-[10px] text-sky-400">（演示中）</span>}
                  </button>
                ))}
                <div className="my-1 border-t border-line" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); onClearMyData(); }}
                  className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-xs text-red-300 hover:bg-red-500/10"
                >
                  <Trash2 size={12} aria-hidden="true" />
                  清空我的数据
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}