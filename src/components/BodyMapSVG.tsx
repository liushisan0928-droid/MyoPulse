import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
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
  untrained: 0.9,
  fatigued: 0.96,
  recovering: 0.94,
  golden: 0.96,
  detraining: 0.82,
};

const STAGE_FILLS: Record<MuscleStage, string> = {
  untrained: '#C7C3BA',
  fatigued: '#A84B3F',
  recovering: '#B07A2E',
  golden: '#5C6F5D',
  detraining: '#6E7B85',
};

const PREVIEW_PRIMARY_STROKE = '#1B3449';
const PREVIEW_SECONDARY_STROKE = '#B07A2E';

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

  // 录入预览高亮：主练深海军蓝实线、协同赭黄虚线；不改变五态填充与解剖路径
  const stroke = previewPrimary
    ? PREVIEW_PRIMARY_STROKE
    : previewSecondary
      ? PREVIEW_SECONDARY_STROKE
      : result.isOverloaded ? '#7F1D1D' : selected ? '#202020' : '#B9B4A9';
  const strokeWidth = previewPrimary ? 0.95 : previewSecondary ? 0.8 : result.isOverloaded ? 0.75 : selected ? 0.58 : 0.45;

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
      fill={STAGE_FILLS[result.stage]}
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
  const anatomy = view === 'front' ? ANTERIOR_ANATOMY : POSTERIOR_ANATOMY;
  const isAnterior = view === 'front';

  const renderPart = (part: AnatomyPart) => {
    if (part.muscleId === null) {
      return (
        <g
          key={part.sourceMuscle}
          fill="#E3DED6"
          fillOpacity={1}
          stroke="#B9B4A9"
          strokeWidth={0.45}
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
        onSelect={onSelect}
        onHover={onHover}
      >
        {part.paths.map((path, index) => <path className="muscle-shape" key={index} d={path} />)}
      </MuscleGroup>
    );
  };

  return (
    <div className="body-view flex min-w-0 flex-1 flex-col items-center">
      <p className="mb-3 text-xs font-medium t3">{isAnterior ? '正面' : '背面'}</p>

      <svg
        viewBox="0 0 100 220"
        className="h-auto w-full max-w-[290px] overflow-visible"
        role="img"
        aria-label={`${isAnterior ? '正面' : '背面'}肌肉恢复状态图`}
      >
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
  // tooltip：首悬延迟 250ms 防误触；400ms 内再悬即开（Emil/Radix）；125ms 强缓出 scale 0.97
  const [shown, setShown] = useState(false);
  const [renderHover, setRenderHover] = useState<HoverState | null>(null);
  const lastHideRef = useRef(0);
  const hoverId = hover?.id ?? null;
  useEffect(() => {
    if (hoverId) {
      if (performance.now() - lastHideRef.current < 400) {
        setShown(true);
        return;
      }
      const timer = window.setTimeout(() => setShown(true), 250);
      return () => window.clearTimeout(timer);
    }
    setShown(false);
    lastHideRef.current = performance.now();
    const timer = window.setTimeout(() => setRenderHover(null), 130);
    return () => window.clearTimeout(timer);
  }, [hoverId]);
  useEffect(() => {
    if (hover) setRenderHover(hover);
  }, [hover]);
  const activeHover = hover ?? renderHover;
  const hoveredResult = activeHover ? results[activeHover.id] : null;
  const tooltipLeft = activeHover ? Math.min(activeHover.x + 16, window.innerWidth - 206) : 0;
  const tooltipTop = activeHover ? Math.min(activeHover.y + 14, window.innerHeight - 130) : 0;
  const tooltipOrigin = activeHover && activeHover.x > window.innerWidth / 2 ? 'right top' : 'left top';

  return (
    <div className="relative flex w-full items-start justify-center gap-2 px-2 py-4 sm:gap-6 sm:px-5">
      <BodyFigure view="front" results={results} selectedId={selectedId} previewPrimaryIds={previewPrimaryIds} previewSecondaryIds={previewSecondaryIds} onSelect={onSelect} onHover={setHover} />
      <div className="mt-10 w-px self-stretch bg-line" aria-hidden="true" />
      <BodyFigure view="back" results={results} selectedId={selectedId} previewPrimaryIds={previewPrimaryIds} previewSecondaryIds={previewSecondaryIds} onSelect={onSelect} onHover={setHover} />

      {activeHover && hoveredResult && (
        <div
          className="tooltip-pop pointer-events-none fixed z-50 w-[200px] rounded-lg border border-line bg-panel p-3.5 shadow-lg"
          data-shown={shown}
          style={{ left: tooltipLeft, top: tooltipTop, transformOrigin: tooltipOrigin }}
          role="status"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium t1">{MUSCLE_BY_ID[activeHover.id].name}</p>
              <p className="mt-0.5 text-[10px] t2">{STAGE_LABELS[hoveredResult.stage]}</p>
            </div>
            <span className="mono text-xl font-semibold t1">
              {hoveredResult.displayFatigue}<span className="text-[10px] t3">%</span>
            </span>
          </div>
          {hoveredResult.isOverloaded && (
            <p className="mt-2 rounded border border-[#A84B3F]/40 bg-[#A84B3F]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#A84B3F]">
              超负荷积压（原始疲劳 {hoveredResult.rawFatigue.toFixed(1)}）
            </p>
          )}
          <div className="mt-3 space-y-1.5 border-t border-line/70 pt-2.5 text-[10px] t2">
            <div className="flex justify-between gap-2">
              <span>距可训练</span>
              <span className="t1">{hoveredResult.hoursToTrainable === 0 ? '已就绪' : `约 ${hoveredResult.hoursToTrainable}h`}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>完全恢复</span>
              <span className="t1">{hoveredResult.hoursToFullRecovery === 0 ? '已完成' : `约 ${hoveredResult.hoursToFullRecovery}h`}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}