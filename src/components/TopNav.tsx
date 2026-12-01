import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, FlaskConical, Plus, Trash2 } from 'lucide-react';
import { DEMO_SCENARIO_LABELS, type AppMode } from '../state/appState';
import { useSlideIndicator } from '../lib/useSlideIndicator';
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
  const { containerRef, indicatorStyle } = useSlideIndicator<HTMLElement>(tab);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className="hairline-b bg-ink">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4 sm:px-8">
        <div className="flex items-baseline gap-2.5">
          <h1 className="serif text-[30px] leading-none tracking-[-0.5px] t1">MyoPulse</h1>
          <span className="text-[10px] tracking-[0.14em] t3">肌肉恢复沙盘</span>
        </div>

        <nav aria-label="主导航" ref={containerRef} className="relative flex items-center gap-1">
          <span aria-hidden="true" className="slide-indicator absolute bottom-0 left-0 h-[2px] bg-[#202020]" style={indicatorStyle} />
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              data-active={tab === id}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => onTabChange(id)}
              className={`px-3 py-1.5 text-[13px] transition-colors ${
                tab === id ? 'font-semibold t1' : 't3 hover:t1'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={onOpenModel} className="btn-ghost">
            <BookOpen size={13} aria-hidden="true" />
            模型与依据
          </button>

          <div className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="btn-ghost"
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
                  className="absolute right-0 z-50 mt-1.5 w-64 rounded-lg border border-line bg-panel py-1.5 shadow-xl"
                >
                  <p className="px-3 pb-1 pt-1 text-[10px] t3">载入示例情景（演示模式，不影响真实数据）</p>
                  {(Object.keys(DEMO_SCENARIO_LABELS) as DemoScenarioId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      onClick={() => { setMenuOpen(false); onEnterDemo(id); }}
                      className="block w-full px-3 py-2 text-left text-xs t1 hover:bg-[#f0ede7]"
                    >
                      {DEMO_SCENARIO_LABELS[id]}
                      {mode === 'demo' && <span className="ml-1 text-[10px] text-[#8A5E1F]">（演示中）</span>}
                    </button>
                  ))}
                  <div className="my-1 border-t border-line" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); onClearMyData(); }}
                    className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-xs text-[#A84B3F] hover:bg-[#A84B3F]/[0.06]"
                  >
                    <Trash2 size={12} aria-hidden="true" />
                    清空我的数据
                  </button>
                </div>
              </>
            )}
          </div>

          <button type="button" onClick={onOpenRecorder} className="btn-primary">
            <Plus size={15} aria-hidden="true" />
            记录训练
          </button>
        </div>
      </div>
    </header>
  );
}