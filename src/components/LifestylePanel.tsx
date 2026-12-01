import type { CSSProperties } from 'react';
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
      <legend className="text-[11px] t2">{label}</legend>
      <div className="mt-1.5 flex gap-1.5">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${
              value === option.id
                ? 'border-[#202020] bg-[#202020] text-[#fbf9f6]'
                : 'border-[#c9c4ba] text-[#6b6a66] hover:border-[#202020]'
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
    <section aria-label="生活情景面板" className="hairline-t pt-4">
      <div className="flex items-baseline justify-between">
        <h3 className="serif text-[22px] t1">生活情景</h3>
        <span className="mono text-[11px] t3">
          恢复倍率 <span className="t1">{localMultiplier.toFixed(2)}</span>
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <div className="flex items-center justify-between text-[11px] t2">
            <label htmlFor="sleep-hours">睡眠时长</label>
            <span className="mono t1">{scenario.sleepHours.toFixed(1)}h</span>
          </div>
          <input
            id="sleep-hours"
            type="range"
            min={4}
            max={10}
            step={0.5}
            value={scenario.sleepHours}
            onChange={(event) => onChange({ ...scenario, sleepHours: Number(event.target.value) })}
            className="range-ink mt-1.5 w-full"
            style={{ '--p': `${((scenario.sleepHours - 4) / 6) * 100}%` } as CSSProperties}
          />
          <div className="mono mt-0.5 flex justify-between text-[11px] t3">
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

      <p className="mt-4 text-[11px] leading-[1.8] t3">
        情景推演模式：调节参数将按统一假设重演整条恢复周期，不代表修改真实历史记录。
      </p>
    </section>
  );
}