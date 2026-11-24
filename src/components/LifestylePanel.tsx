import type { CaloricPhase, LifestyleScenario, ProteinStatus } from '../types/myopulse';

interface LifestylePanelProps {
  scenario: LifestyleScenario;
  localMultiplier: number;
  onChange: (scenario: LifestyleScenario) => void;
}

const CALORIC_OPTIONS: { id: CaloricPhase; label: string }[] = [
  { id: 'deficit', label: '热量缺口' },
  { id: 'maintenance', label: '热量维持' },
  { id: 'surplus', label: '热量盈余' },
];

const PROTEIN_OPTIONS: { id: ProteinStatus; label: string }[] = [
  { id: 'low', label: '蛋白偏低' },
  { id: 'adequate', label: '蛋白达标' },
  { id: 'high', label: '蛋白充足' },
];

function OptionGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-xs text-slate-400">{label}</legend>
      <div className="mt-1.5 flex gap-1.5">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={`flex-1 rounded-lg border px-2 py-1.5 text-xs transition ${
              value === option.id
                ? 'border-emerald-500/50 bg-emerald-500/10 font-medium text-emerald-300'
                : 'border-line text-slate-400 hover:border-slate-600'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** 生活情景面板：全局假设参数，按统一假设重演整条恢复周期。 */
export default function LifestylePanel({ scenario, localMultiplier, onChange }: LifestylePanelProps) {
  return (
    <section aria-label="生活情景面板" className="panel p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-200">生活情景</h2>
        <span className="text-[11px] text-slate-500">
          恢复倍率 <span className="font-mono text-slate-300">{localMultiplier.toFixed(2)}</span>
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="sleep-hours" className="text-xs text-slate-400">睡眠时长</label>
            <span className="font-mono text-xs text-slate-200">{scenario.sleepHours.toFixed(1)}h</span>
          </div>
          <input
            id="sleep-hours"
            type="range"
            min={4}
            max={10}
            step={0.5}
            value={scenario.sleepHours}
            onChange={(event) => onChange({ ...scenario, sleepHours: Number(event.target.value) })}
            className="mt-1.5 w-full accent-emerald-400"
          />
          <div className="mt-0.5 flex justify-between text-[10px] text-slate-600">
            <span>4h</span>
            <span>7h</span>
            <span>10h</span>
          </div>
        </div>

        <OptionGroup
          label="热量情景"
          options={CALORIC_OPTIONS}
          value={scenario.caloricPhase}
          onChange={(caloricPhase) => onChange({ ...scenario, caloricPhase })}
        />
        <OptionGroup
          label="蛋白质情景"
          options={PROTEIN_OPTIONS}
          value={scenario.proteinStatus}
          onChange={(proteinStatus) => onChange({ ...scenario, proteinStatus })}
        />
      </div>

      <p className="mt-4 rounded-lg border border-line bg-ink/40 p-2.5 text-[11px] leading-relaxed text-slate-500">
        情景推演模式：调节参数将按统一假设重演整条恢复周期，不代表修改真实历史记录。
      </p>
    </section>
  );
}