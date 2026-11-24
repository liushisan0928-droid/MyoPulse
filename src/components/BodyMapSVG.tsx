import { useId, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ANTERIOR_ANATOMY, POSTERIOR_ANATOMY, type AnatomyPart } from '../data/anatomyPaths';
import { MUSCLE_BY_ID } from '../data/muscles';
import type {
  BodyView,
  MuscleId,
  MuscleSimulationResult,
  MuscleStage,
} from '../types/myopulse';
import { STAGE_LABELS } from './labels';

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

/** 超负荷“!”标识锚点（viewBox 坐标，正/背面各自挂载点）。 */
const OVERLOAD_ANCHORS: Record<MuscleId, Partial<Record<BodyView, [number, number]>>> = {
  chest: { front: [50, 50] },
  front_delts: { front: [24, 45] },
  side_delts: { front: [18.5, 48], back: [15.5, 49] },
  rear_delts: { back: [22, 45] },
  lats: { back: [38, 62] },
  upper_back: { back: [50, 38] },
  lower_back: { back: [50, 88] },
  biceps: { front: [23, 62] },
  triceps: { back: [20, 66] },
  abs: { front: [50, 80] },
  quads: { front: [33, 120] },
  glutes: { back: [40, 112] },
  hamstrings: { back: [33, 142] },
  calves: { back: [32, 180] },
};

interface HoverState {
  id: MuscleId;
  x: number;
  y: number;
}

interface MuscleGroupProps {
  id: MuscleId;
  view: BodyView;
  result: MuscleSimulationResult;
  selected: boolean;
  previewPrimary: boolean;
  previewSecondary: boolean;
  gradientPrefix: string;
  onSelect: (id: MuscleId) => void;
  onHover: (hover: HoverState | null) => void;
  children: ReactNode;
}

function MuscleGroup({
  id,
  view,
  result,
  selected,
  previewPrimary,
  previewSecondary,
  gradientPrefix,
  onSelect,
  onHover,
  children,
}: MuscleGroupProps) {
  const muscle = MUSCLE_BY_ID[id];
  const anchor = OVERLOAD_ANCHORS[id][view];
  const updatePosition = (event: MouseEvent<SVGGElement>) => {
    onHover({ id, x: event.clientX, y: event.clientY });
  };
  const handleKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(id);
    }
  };
  const label = `${muscle.name}，${STAGE_LABELS[result.stage]}，疲劳 ${result.displayFatigue}%${result.isOverloaded ? '，超负荷积压' : ''}`;

  // 录入预览高亮：主练亮青实线、协同琥珀虚线；不改变五态填充与解剖路径
  const stroke = previewPrimary
    ? '#67E8F9'
    : previewSecondary
      ? '#F59E0B'
      : result.isOverloaded ? '#7F1D1D' : selected ? '#D9F9EE' : '#172738';
  const strokeWidth = previewPrimary ? 0.95 : previewSecondary ? 0.8 : result.isOverloaded ? 0.75 : selected ? 0.58 : 0.32;

  return (
    <g
      className={`muscle-group stage-${result.stage}`}
      data-muscle-id={id}
      data-fatigue={result.displayFatigue}
      data-stage={result.stage}
      data-overloaded={result.isOverloaded || undefined}
      data-preview={previewPrimary ? 'primary' : previewSecondary ? 'secondary' : undefined}
      role="button"
      tabIndex={0}
      aria-label={label}
      fill={`url(#${gradientPrefix}-${result.stage})`}
      fillOpacity={previewPrimary || previewSecondary ? 1 : STAGE_OPACITY[result.stage]}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={previewSecondary ? '1.6 1' : undefined}
      strokeLinejoin="round"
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
      <title>{label}</title>
      {children}
      {result.isOverloaded && anchor && (
        <g pointerEvents="none" aria-hidden="true">
          <circle cx={anchor[0]} cy={anchor[1]} r={2.8} fill="#7F1D1D" stroke="#FCA5A5" strokeWidth={0.35} />
          <text
            x={anchor[0]}
            y={anchor[1] + 1.5}
            textAnchor="middle"
            fontSize={4.2}
            fontWeight={700}
            fill="#FECACA"
          >
            !
          </text>
        </g>
      )}
    </g>
  );
}

interface BodyFigureProps {
  view: BodyView;
  results: Record<MuscleId, MuscleSimulationResult>;
  selectedId: MuscleId;
  previewPrimaryIds: MuscleId[];
  previewSecondaryIds: MuscleId[];
  onSelect: (id: MuscleId) => void;
  onHover: (hover: HoverState | null) => void;
}

function BodyFigure({ view, results, selectedId, previewPrimaryIds, previewSecondaryIds, onSelect, onHover }: BodyFigureProps) {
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
        view={view}
        result={results[id]}
        selected={selectedId === id}
        previewPrimary={previewPrimaryIds.includes(id)}
        previewSecondary={previewSecondaryIds.includes(id)}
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
      <p className="mb-3 text-xs font-medium text-slate-400">{isAnterior ? '正面' : '背面'}</p>

      <svg
        viewBox="0 0 100 220"
        className="h-auto w-full max-w-[275px] overflow-visible"
        role="img"
        aria-label={`${isAnterior ? '正面' : '背面'}肌肉恢复状态图`}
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
        </defs>
        <g transform={isAnterior ? 'scale(1 1.1)' : undefined}>{anatomy.map(renderPart)}</g>
      </svg>
    </div>
  );
}

interface BodyMapSVGProps {
  results: Record<MuscleId, MuscleSimulationResult>;
  selectedId: MuscleId;
  onSelect: (id: MuscleId) => void;
  /** 外部录入预览：抽屉点选动作时实时高亮主练（亮青）/协同（琥珀虚线），不改解剖路径。 */
  previewPrimaryIds?: MuscleId[];
  previewSecondaryIds?: MuscleId[];
}

export default function BodyMapSVG({ results, selectedId, onSelect, previewPrimaryIds = [], previewSecondaryIds = [] }: BodyMapSVGProps) {
  const [hover, setHover] = useState<HoverState | null>(null);
  const hoveredResult = hover ? results[hover.id] : null;
  const tooltipLeft = hover ? Math.min(hover.x + 16, window.innerWidth - 206) : 0;
  const tooltipTop = hover ? Math.min(hover.y + 14, window.innerHeight - 130) : 0;

  return (
    <div className="relative flex w-full items-start justify-center gap-2 px-2 py-4 sm:gap-6 sm:px-5">
      <BodyFigure view="front" results={results} selectedId={selectedId} previewPrimaryIds={previewPrimaryIds} previewSecondaryIds={previewSecondaryIds} onSelect={onSelect} onHover={setHover} />
      <div className="mt-10 w-px self-stretch bg-line" aria-hidden="true" />
      <BodyFigure view="back" results={results} selectedId={selectedId} previewPrimaryIds={previewPrimaryIds} previewSecondaryIds={previewSecondaryIds} onSelect={onSelect} onHover={setHover} />

      {hover && hoveredResult && (
        <div
          className="pointer-events-none fixed z-50 w-[190px] rounded-xl border border-white/10 bg-slate-950/90 p-3.5 shadow-2xl shadow-black/40"
          style={{ left: tooltipLeft, top: tooltipTop }}
          role="status"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-100">{MUSCLE_BY_ID[hover.id].name}</p>
              <p className="mt-0.5 text-[10px] text-slate-400">{STAGE_LABELS[hoveredResult.stage]}</p>
            </div>
            <span className="font-mono text-xl font-semibold text-slate-100">
              {hoveredResult.displayFatigue}<span className="text-[10px] text-slate-500">%</span>
            </span>
          </div>
          {hoveredResult.isOverloaded && (
            <p className="mt-2 rounded border border-red-500/40 bg-red-500/10 px-1.5 py-0.5 text-[10px] font-medium text-red-300">
              超负荷积压（原始疲劳 {hoveredResult.rawFatigue.toFixed(1)}）
            </p>
          )}
          <div className="mt-3 space-y-1.5 border-t border-white/[0.07] pt-2.5 text-[10px] text-slate-400">
            <div className="flex justify-between gap-2">
              <span>距可训练</span>
              <span className="text-slate-200">{hoveredResult.hoursToTrainable === 0 ? '已就绪' : `约 ${hoveredResult.hoursToTrainable}h`}</span>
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