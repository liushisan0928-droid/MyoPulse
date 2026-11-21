import { useId, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ANTERIOR_ANATOMY, POSTERIOR_ANATOMY, type AnatomyPart } from '../data/anatomyPaths';
import { MUSCLE_BY_ID } from '../data/myopulse';
import type {
  BodyView,
  MuscleId,
  MuscleSimulationResult,
  MuscleStage,
} from '../types/myopulse';

const STAGE_OPACITY: Record<MuscleStage, number> = {
  untrained: 0.62,
  fatigued: 0.96,
  recovering: 0.92,
  golden: 0.96,
  detraining: 0.6,
};

const STAGE_GRADIENTS: Record<MuscleStage, [string, string]> = {
  untrained: ['#527D78', '#263F43'],
  fatigued: ['#FB7185', '#B91C1C'],
  recovering: ['#FCD34D', '#B45309'],
  golden: ['#86EFAC', '#16A34A'],
  detraining: ['#8193A9', '#3E4C61'],
};

const STAGE_GLOW: Partial<Record<MuscleStage, string>> = {
  fatigued: '#EF4444',
  recovering: '#F59E0B',
  golden: '#22C55E',
};

interface HoverState {
  id: MuscleId;
  x: number;
  y: number;
}

interface MuscleGroupProps {
  id: MuscleId;
  result: MuscleSimulationResult;
  selected: boolean;
  gradientPrefix: string;
  onSelect: (id: MuscleId) => void;
  onHover: (hover: HoverState | null) => void;
  children: ReactNode;
}

function MuscleGroup({
  id,
  result,
  selected,
  gradientPrefix,
  onSelect,
  onHover,
  children,
}: MuscleGroupProps) {
  const muscle = MUSCLE_BY_ID[id];
  const glowColor = STAGE_GLOW[result.stage];
  const updatePosition = (event: MouseEvent<SVGGElement>) => {
    onHover({ id, x: event.clientX, y: event.clientY });
  };
  const handleKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(id);
    }
  };

  return (
    <g
      className={`muscle-group stage-${result.stage}`}
      data-muscle-id={id}
      data-fatigue={result.displayFatigue}
      data-stage={result.stage}
      role="button"
      tabIndex={0}
      aria-label={`${muscle.name}，疲劳 ${result.displayFatigue}%`}
      fill={`url(#${gradientPrefix}-${result.stage})`}
      fillOpacity={STAGE_OPACITY[result.stage]}
      stroke={result.isOverloaded ? '#7F1D1D' : selected ? '#D9F9EE' : '#172738'}
      strokeWidth={result.isOverloaded ? 0.75 : selected ? 0.58 : 0.32}
      strokeLinejoin="round"
      filter={glowColor ? `url(#${gradientPrefix}-${result.stage}-glow)` : undefined}
      onClick={() => onSelect(id)}
      onKeyDown={handleKeyDown}
      onMouseEnter={updatePosition}
      onMouseMove={updatePosition}
      onMouseLeave={() => onHover(null)}
      onFocus={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        onHover({ id, x: bounds.right, y: bounds.top + bounds.height / 2 });
      }}
      onBlur={() => onHover(null)}
    >
      <title>{`${muscle.name} · ${result.displayFatigue}%`}</title>
      {children}
    </g>
  );
}

interface BodyFigureProps {
  view: BodyView;
  results: Record<MuscleId, MuscleSimulationResult>;
  selectedId: MuscleId;
  onSelect: (id: MuscleId) => void;
  onHover: (hover: HoverState | null) => void;
}

function BodyFigure({ view, results, selectedId, onSelect, onHover }: BodyFigureProps) {
  const reactId = useId();
  const gradientPrefix = `anatomy-${reactId.replace(/:/g, '')}`;
  const anatomy = view === 'front' ? ANTERIOR_ANATOMY : POSTERIOR_ANATOMY;
  const isAnterior = view === 'front';

  const renderPart = (part: AnatomyPart) => {
    if (part.muscleId === null) {
      return (
        <g
          key={part.sourceMuscle}
          fill="#162033"
          fillOpacity={0.88}
          stroke="#293850"
          strokeWidth={0.34}
          strokeLinejoin="round"
          pointerEvents="none"
        >
          {part.paths.map((path, index) => <path key={index} d={path} />)}
        </g>
      );
    }

    const id = part.muscleId;
    return (
      <MuscleGroup
        key={part.sourceMuscle}
        id={id}
        result={results[id]}
        selected={selectedId === id}
        gradientPrefix={gradientPrefix}
        onSelect={onSelect}
        onHover={onHover}
      >
        {part.paths.map((path, index) => <path className="muscle-shape" key={index} d={path} />)}
      </MuscleGroup>
    );
  };

  return (
    <div className="body-view flex min-w-0 flex-1 flex-col items-center">
      <div className="mb-3 flex w-full items-center justify-center gap-2 text-center">
        <span className="h-px w-5 bg-gradient-to-r from-transparent to-slate-700" />
        <p className="text-[9px] font-medium tracking-[0.18em] text-slate-400">
          {isAnterior ? 'ANTERIOR' : 'POSTERIOR'}
          <span className="mx-1.5 text-slate-700">//</span>
          <span className="tracking-[0.12em] text-slate-500">{isAnterior ? '正面' : '背面'}</span>
        </p>
        <span className="h-px w-5 bg-gradient-to-l from-transparent to-slate-700" />
      </div>

      <svg
        viewBox="0 0 100 220"
        className="h-auto w-full max-w-[275px] overflow-visible"
        role="img"
        aria-label={`${isAnterior ? '正面' : '背面'}肌肉恢复热力图`}
      >
        <defs>
          {(Object.entries(STAGE_GRADIENTS) as [MuscleStage, [string, string]][]).map(
            ([stage, [start, end]]) => (
              <linearGradient id={`${gradientPrefix}-${stage}`} key={stage} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={start} />
                <stop offset="52%" stopColor={start} stopOpacity={0.82} />
                <stop offset="100%" stopColor={end} />
              </linearGradient>
            ),
          )}
          {(Object.entries(STAGE_GLOW) as [MuscleStage, string][]).map(([stage, color]) => (
            <filter id={`${gradientPrefix}-${stage}-glow`} key={stage} x="-45%" y="-45%" width="190%" height="190%">
              <feDropShadow dx="0" dy="0" stdDeviation="0.75" floodColor={color} floodOpacity={stage === 'golden' ? 0.72 : 0.46} />
              <feDropShadow dx="0" dy="0" stdDeviation="1.65" floodColor={color} floodOpacity={stage === 'golden' ? 0.24 : 0.14} />
            </filter>
          ))}
        </defs>
        <g transform={isAnterior ? 'scale(1 1.1)' : undefined}>{anatomy.map(renderPart)}</g>
      </svg>

      <div className="mt-2 flex items-center gap-2 text-[8px] uppercase tracking-[0.2em] text-slate-700">
        <span>{isAnterior ? 'ANT-01' : 'POS-02'}</span>
        <span className="h-0.5 w-0.5 rounded-full bg-slate-700" />
        <span>Live model</span>
      </div>
    </div>
  );
}

interface BodyMapSVGProps {
  results: Record<MuscleId, MuscleSimulationResult>;
  selectedId: MuscleId;
  onSelect: (id: MuscleId) => void;
}

export default function BodyMapSVG({ results, selectedId, onSelect }: BodyMapSVGProps) {
  const [hover, setHover] = useState<HoverState | null>(null);
  const hoveredResult = hover ? results[hover.id] : null;
  const tooltipLeft = hover ? Math.min(hover.x + 16, window.innerWidth - 206) : 0;
  const tooltipTop = hover ? Math.min(hover.y + 14, window.innerHeight - 116) : 0;

  return (
    <div className="body-holo-grid relative flex w-full items-start justify-center gap-2 rounded-2xl px-2 py-4 sm:gap-6 sm:px-5">
      <BodyFigure view="front" results={results} selectedId={selectedId} onSelect={onSelect} onHover={setHover} />
      <div className="body-view-divider mt-10 self-stretch" aria-hidden="true" />
      <BodyFigure view="back" results={results} selectedId={selectedId} onSelect={onSelect} onHover={setHover} />

      {hover && hoveredResult && (
        <div
          className="pointer-events-none fixed z-50 w-[190px] rounded-xl border border-white/10 bg-slate-950/85 p-3.5 shadow-2xl shadow-black/40 backdrop-blur-xl"
          style={{ left: tooltipLeft, top: tooltipTop }}
          role="status"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.16em] text-slate-500">Muscle telemetry</p>
              <p className="mt-1 text-xs font-medium text-slate-100">{MUSCLE_BY_ID[hover.id].name}</p>
            </div>
            <span className="font-mono text-xl font-semibold text-emerald-300">
              {hoveredResult.displayFatigue}<span className="text-[10px] text-slate-500">%</span>
            </span>
          </div>
          <div className="mt-3 space-y-1.5 border-t border-white/[0.07] pt-2.5 text-[10px] text-slate-400">
            <div className="flex justify-between gap-2">
              <span>可练窗口</span>
              <span className="text-slate-200">{hoveredResult.hoursToTrainable === 0 ? '已进入' : `约 ${hoveredResult.hoursToTrainable}h 后`}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>完全恢复</span>
              <span className="text-slate-200">{hoveredResult.hoursToFullRecovery === 0 ? '已完成' : `约 ${hoveredResult.hoursToFullRecovery}h`}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
