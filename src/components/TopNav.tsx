import { useEffect, useState } from 'react';
import { Activity, BookOpen, ChevronDown, FlaskConical, Plus, Trash2 } from 'lucide-react';
import { DEMO_SCENARIO_LABELS, type AppMode } from '../state/appState';
import type { DemoScenarioId } from '../data/scenarios';

export type AppTab = 'today' | 'calendar';

const TABS: { id: AppTab; label: string }[] = [
  { id: 'today', label: '今日状态' },
  { id: 'calendar', label: '训练日历' },
];

interface TopNavProps {
  tab: AppTab;
  mode: AppMode;
  onTabChange: (tab: AppTab) => void;
  onOpenModel: () => void;
  onEnterDemo: (scenarioId: DemoScenarioId) => void;
  onClearMyData: () => void;
  onOpenRecorder: () => void;
}

export default function TopNav({ tab, mode, onTabChange, onOpenModel, onEnterDemo, onClearMyData, onOpenRecorder }: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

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
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
            <Activity size={18} aria-hidden="true" />
          </span>
          <h1 className="text-base font-bold leading-tight text-white">MyoPulse</h1>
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

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenModel}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-ink/60 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600"
          >
            <BookOpen size={13} aria-hidden="true" />
            模型与依据
          </button>

          <div className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-ink/60 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600"
            >
              <FlaskConical size={13} aria-hidden="true" />
              示例情景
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

          <button
            type="button"
            onClick={onOpenRecorder}
            className="flex items-center gap-1 rounded-lg bg-emerald-500/90 px-3.5 py-1.5 text-sm font-medium text-emerald-950 hover:bg-emerald-400"
          >
            <Plus size={15} aria-hidden="true" />
            记录训练
          </button>
        </div>
      </div>
    </header>
  );
}