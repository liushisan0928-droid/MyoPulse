import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, ChevronDown, Info, Plus, Search, Trash2, X } from 'lucide-react';
import { EXERCISE_BY_ID, EXERCISES, snapshotExercise } from '../data/exercises';
import { MUSCLES, MUSCLE_BY_ID } from '../data/muscles';
import {
  buildCommonExercises,
  exerciseMatchesQuickTag,
  exerciseMatchesSearch,
  mergeComboIds,
  previewMuscles,
  QUICK_REGION_TAGS,
  SPLIT_COMBOS,
  type QuickRegionTag,
  type SplitCombo,
} from '../data/quickEntry';
import { calculateGroupLoad, simulateBodyState } from '../engine/simulator';
import { getTrainingDecision } from '../engine/decision';
import { validateSessionComposition, validateWorkoutSession } from '../engine/validation';
import type {
  ExerciseDefinition,
  Intensity,
  LifestyleScenario,
  LoggedExercise,
  MuscleId,
  WorkoutSession,
} from '../types/myopulse';
import { INTENSITY_LABELS, SHORT_MUSCLE_NAMES, toDatetimeLocalValue } from './labels';
import { useFocusTrap } from '../lib/useFocusTrap';
import { useSlideIndicator } from '../lib/useSlideIndicator';
import { toast } from '../lib/toast';

export interface DrawerRequest {
  token: number;
  exerciseId?: string;
  muscleId?: MuscleId;
  repeat?: LoggedExercise[];
  /** 就地补录入口带来的显式发生时间（如日历选中日期），仅在全新草稿时生效。 */
  performedAtMs?: number;
}

interface QuickRecordDrawerProps {
  open: boolean;
  /** 键盘（Escape）关闭即时态：0ms，不做动画（Emil 频率规则）。 */
  instantClose: boolean;
  onClose: (instant?: boolean) => void;
  request: DrawerRequest | null;
  nowMs: number;
  clock: () => number;
  isDemo: boolean;
  activeSessions: WorkoutSession[];
  activeScenario: LifestyleScenario;
  /** 日历选中日期带来的默认发生时间；仅在全新草稿时应用，不回填已有草稿与“再练一次”。 */
  defaultPerformedAtMs: number | null;
  /** 返回是否已可靠接收；失败时保留表单以便重试。 */
  onSave: (session: WorkoutSession) => boolean;
  onPreviewChange: (primaryIds: MuscleId[], secondaryIds: MuscleId[]) => void;
}

const INTENSITY_OPTIONS: Intensity[] = ['low', 'medium', 'high'];

function createSessionId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `session_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function ExerciseInfo({ exercise }: { exercise: ExerciseDefinition }) {
  const primary = Object.entries(exercise.primaryWeights).filter(([, w]) => w > 0);
  const secondary = Object.entries(exercise.secondaryWeights).filter(([, w]) => w > 0);
  return (
    <div className="col-span-2 rounded-md bg-[#f0ede7] p-2.5 text-[11px] leading-relaxed t2">
      <p className="t1">
        主要练到：{primary.map(([id, w]) => `${MUSCLE_BY_ID[id as MuscleId].name} ${w.toFixed(2)}`).join('、')}
      </p>
      <p className="mt-0.5">
        也会带到：{secondary.length > 0
          ? secondary.map(([id, w]) => `${MUSCLE_BY_ID[id as MuscleId].name} ${w.toFixed(2)}`).join('、')
          : '无'}
      </p>
      <p className="mt-0.5 t3">
        稳定与说明：{exercise.stabilizerNotes.join('；')}（仅教育说明，不计疲劳）
      </p>
    </div>
  );
}

/** 全局非遮挡式右侧快捷记录抽屉（Oura 纸面编辑风）。 */
export default function QuickRecordDrawer({
  open,
  instantClose,
  onClose,
  request,
  nowMs,
  clock,
  isDemo,
  activeSessions,
  activeScenario,
  defaultPerformedAtMs,
  onSave,
  onPreviewChange,
}: QuickRecordDrawerProps) {
  const [items, setItems] = useState<LoggedExercise[]>([]);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [unifiedIntensity, setUnifiedIntensity] = useState<Intensity>('medium');
  const [timeValue, setTimeValue] = useState<string | null>(null);
  const [timeExpanded, setTimeExpanded] = useState(false);
  const [note, setNote] = useState('');
  const [noteExpanded, setNoteExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState<QuickRegionTag>('common');
  const [infoId, setInfoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const asideRef = useRef<HTMLElement | null>(null);
  useFocusTrap(open, asideRef);
  const { containerRef: tagBarRef, indicatorStyle: tagIndicatorStyle } = useSlideIndicator<HTMLDivElement>(tag);

  // Vaul 式拖拽甩脱：拖过 25% 宽或甩速 >0.4px/ms 即关；反向边界阻尼；pointer capture；多触保护
  const dragRef = useRef<{ pointerId: number; startX: number; startT: number; dx: number } | null>(null);
  const handleDragDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const aside = asideRef.current;
    if (!aside) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startT: performance.now(), dx: 0 };
    aside.dataset.dragging = 'true';
  };
  const handleDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const aside = asideRef.current;
    if (!drag || !aside || drag.pointerId !== event.pointerId) return;
    let dx = event.clientX - drag.startX;
    if (dx < 0) dx = dx / (1 + Math.abs(dx) / 60);
    drag.dx = dx;
    aside.style.transform = `translateX(${dx}px)`;
  };
  const handleDragUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const aside = asideRef.current;
    if (!drag || !aside || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    delete aside.dataset.dragging;
    if (event.type === 'pointercancel') {
      aside.style.transition = 'transform 200ms var(--ease-out)';
      aside.style.transform = 'translateX(0)';
      window.setTimeout(() => {
        aside.style.transition = '';
        aside.style.transform = '';
      }, 220);
      return;
    }
    const elapsed = Math.max(1, performance.now() - drag.startT);
    const velocity = drag.dx / elapsed;
    if (drag.dx >= aside.offsetWidth * 0.25 || velocity > 0.4) {
      aside.style.transform = '';
      onClose();
    } else {
      aside.style.transition = 'transform 200ms var(--ease-out)';
      aside.style.transform = 'translateX(0)';
      window.setTimeout(() => {
        aside.style.transition = '';
        aside.style.transform = '';
      }, 220);
    }
  };

  // 外部带入请求：每个令牌只处理一次（StrictMode 安全）
  const lastToken = useRef<number | null>(null);
  const lastRequestToken = useRef<number | null>(null);
  useEffect(() => {
    if (!request || request.token === lastToken.current) return;
    lastToken.current = request.token;
    // 显式预填时间（如就地补录按钮）
    if (request.performedAtMs != null) {
      setTimeValue(toDatetimeLocalValue(request.performedAtMs));
    }
    if (request.repeat) {
      const copies = request.repeat.map((item) => ({ ...item, primaryWeights: { ...item.primaryWeights }, secondaryWeights: { ...item.secondaryWeights } }));
      const check = validateSessionComposition(copies);
      if (check.valid) {
        setItems(copies);
        setDraftId(createSessionId());
        setUnifiedIntensity(copies[0]?.intensity ?? 'medium');
        // 再练一次：时间自动为当前（刚刚），显式预填优先
        if (request.performedAtMs == null) setTimeValue(null);
        setNote('');
        setError(null);
      }
    } else if (request.exerciseId) {
      const definition = EXERCISE_BY_ID[request.exerciseId];
      if (definition) tryAdd(definition);
      if (request.performedAtMs == null) setTimeValue(null);
    } else if (request.muscleId) {
      setTag(MUSCLE_BY_ID[request.muscleId].region);
      if (request.performedAtMs == null) setTimeValue(null);
    } else if (request.performedAtMs == null) {
      // 纯「+ 记录训练」按钮：回落到刚刚
      setTimeValue(null);
    }
    lastRequestToken.current = request.token;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.token]);

  // 人体图实时预览：抽屉打开时同步主练/协同高亮，关闭即清空
  useEffect(() => {
    if (!open) {
      onPreviewChange([], []);
      return;
    }
    const { primaryIds, secondaryIds } = previewMuscles(items);
    onPreviewChange(primaryIds, secondaryIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, open]);

  // 日历选中日期 → 全新草稿的默认发生时间（该日当前时分）；已有草稿或“再练一次”不回填
  useEffect(() => {
    if (!open) return;
    const freshExplicit = request && request.performedAtMs != null && request.token === lastRequestToken.current;
    if (freshExplicit) return;
    if (items.length > 0) return;
    if (defaultPerformedAtMs !== null && timeValue === null) {
      setTimeValue(toDatetimeLocalValue(defaultPerformedAtMs));
    } else if (defaultPerformedAtMs === null && timeValue !== null) {
      // 今日状态/未选日期 → 全新草稿默认回到“刚刚”
      setTimeValue(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultPerformedAtMs]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const tryAdd = (definition: ExerciseDefinition) => {
    const candidate = snapshotExercise(definition, unifiedIntensity);
    const check = validateSessionComposition([...items, candidate]);
    if (!check.valid) {
      setError(check.errors.join('；'));
      return;
    }
    setItems((current) =>
      current.some((item) => item.exerciseId === definition.exerciseId) ? current : [...current, candidate],
    );
    setDraftId((current) => current ?? createSessionId());
    setError(null);
  };

  const toggleExercise = (definition: ExerciseDefinition) => {
    if (items.some((item) => item.exerciseId === definition.exerciseId)) {
      setItems((current) => current.filter((item) => item.exerciseId !== definition.exerciseId));
    } else {
      tryAdd(definition);
    }
  };

  const applyCombo = (combo: SplitCombo) => {
    const mergedIds = mergeComboIds(items.map((item) => item.exerciseId), combo);
    const merged = mergedIds.map((id) =>
      items.find((item) => item.exerciseId === id) ?? snapshotExercise(EXERCISE_BY_ID[id], unifiedIntensity),
    );
    const check = validateSessionComposition(merged);
    if (!check.valid) {
      toast(`组合未加入：${check.errors[0]}`, 'warn');
      return;
    }
    setItems(merged);
    setDraftId((current) => current ?? createSessionId());
    setError(null);
    toast(`已加入「${combo.label}」`, 'ok');
  };

  const visibleExercises = useMemo(() => {
    if (tag === 'common') {
      return buildCommonExercises(activeSessions).filter((exercise) => exerciseMatchesSearch(exercise, search));
    }
    return EXERCISES.filter((exercise) => exerciseMatchesQuickTag(exercise, tag) && exerciseMatchesSearch(exercise, search));
  }, [tag, search, activeSessions]);

  const performedAtMs = timeValue === null ? null : Date.parse(timeValue);

  const preview = useMemo(() => {
    if (items.length === 0) return null;
    const safePerformedAt = performedAtMs !== null && Number.isFinite(performedAtMs) ? Math.min(performedAtMs, nowMs) : nowMs;
    const load = calculateGroupLoad({ performedAt: safePerformedAt, sessionIds: ['draft'], exercises: items });
    const draftSession: WorkoutSession = {
      id: draftId ?? 'draft', performedAt: safePerformedAt, createdAt: nowMs, exercises: items, schemaVersion: 3,
    };
    const simulation = simulateBodyState([...activeSessions, draftSession], activeScenario, nowMs, 0);
    return { load, risks: getTrainingDecision(simulation, activeScenario).synergyRisks };
  }, [items, performedAtMs, nowMs, activeSessions, activeScenario, draftId]);

  const resetDraft = () => {
    setItems([]);
    setDraftId(null);
    setUnifiedIntensity('medium');
    setTimeValue(null);
    setTimeExpanded(false);
    setNote('');
    setNoteExpanded(false);
    setError(null);
  };

  const handleSave = () => {
    const saveNowMs = clock();
    if (items.length === 0) {
      setError('请先点选至少一个动作。');
      return;
    }
    const performedAt = performedAtMs ?? saveNowMs;
    if (!Number.isFinite(performedAt)) {
      setError('请选择合法的训练日期与时间。');
      return;
    }
    if (performedAt > saveNowMs) {
      setError('训练时间晚于当前时间，请调整为已发生的时间。');
      return;
    }
    const session: WorkoutSession = {
      id: draftId ?? createSessionId(),
      performedAt,
      createdAt: saveNowMs,
      exercises: items,
      note: note.trim() === '' ? undefined : note.trim(),
      schemaVersion: 3,
    };
    const validation = validateWorkoutSession(session, saveNowMs);
    if (!validation.valid) {
      setError(validation.errors.join('；'));
      return;
    }
    if (onSave(session)) {
      resetDraft();
      onClose();
    } else {
      setError('当前修改未保存，表单已保留，可重试或稍后再存。');
    }
  };

  const timeLabel = performedAtMs !== null && Number.isFinite(performedAtMs)
    ? toDatetimeLocalValue(performedAtMs).replace('T', ' ')
    : '刚刚';

  return (
    <aside
      ref={asideRef}
      data-open={open}
      data-instant={instantClose}
      aria-label="快捷记录抽屉"
      aria-hidden={!open}
      className="drawer-slide fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-panel shadow-xl sm:w-[420px]"
      style={{
        transform: open ? 'translateX(0)' : 'translateX(100%)',
        visibility: open ? 'visible' : 'hidden',
      }}
    >
      <div
        className="hairline-ink-b flex cursor-grab touch-none select-none items-baseline gap-2 px-5 py-4 active:cursor-grabbing"
        onPointerDown={handleDragDown}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragUp}
        onPointerCancel={handleDragUp}
        title="向右拖拽可关闭抽屉"
      >
        <h2 className="serif text-[26px] t1">记录训练</h2>
        {isDemo && <span className="text-[11px] text-[#8A5E1F]">演示模式 · 仅写入内存</span>}
        <button
          type="button"
          onClick={() => onClose()}
          aria-label="关闭记录抽屉"
          className="btn-ghost ml-auto"
        >
          <X size={15} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
        <div className="scroll-fade-x flex gap-1.5 overflow-x-auto pb-1" aria-label="一键分化组合">
          {SPLIT_COMBOS.map((combo) => (
            <button
              key={combo.id}
              type="button"
              onClick={() => applyCombo(combo)}
              className="shrink-0 rounded-full border border-[#c9c4ba] px-3 py-1.5 text-xs t2 hover:border-[#202020] hover:t1"
            >
              {combo.label}
            </button>
          ))}
        </div>

        <div className="relative mt-2">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 t3" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索动作名称或别名"
            aria-label="搜索动作"
            className="w-full rounded-md border border-line bg-[#f0ede7] py-2 pl-8 pr-2.5 text-xs t1 placeholder:text-[#6E6D69]"
          />
        </div>

        <div ref={tagBarRef} className="scroll-fade-x relative mt-2 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="部位标签">
          <span aria-hidden="true" className="slide-indicator absolute bottom-0 left-0 h-[2px] bg-[#202020]" style={tagIndicatorStyle} />
          {QUICK_REGION_TAGS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              data-active={tag === id}
              aria-pressed={tag === id}
              onClick={() => setTag(id)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                tag === id ? 'font-semibold t1' : 't3 hover:t1'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5" aria-label="动作快选网格">
          {visibleExercises.map((exercise) => {
            const selected = items.some((item) => item.exerciseId === exercise.exerciseId);
            const primaryNames = Object.keys(exercise.primaryWeights)
              .map((id) => SHORT_MUSCLE_NAMES[id as MuscleId])
              .join(' · ');
            return (
              <div key={exercise.exerciseId} className="contents">
                <div
                  role="checkbox"
                  aria-checked={selected}
                  aria-label={`${exercise.name}${exercise.kind === 'generic_template' ? '（粗估模板）' : ''}`}
                  tabIndex={0}
                  onClick={() => toggleExercise(exercise)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      toggleExercise(exercise);
                    }
                  }}
                  className={`pressable relative cursor-pointer rounded-md border p-2.5 pr-7 ${
                    selected
                      ? 'border-[#202020] bg-[#ECE6DC]'
                      : 'border-transparent bg-[#f0ede7] hover:border-[#c9c4ba]'
                  }`}
                >
                  <p className="text-xs font-medium leading-snug t1">{exercise.name}</p>
                  <p className="mt-1 text-[10px] leading-snug t3">
                    {primaryNames}
                    {exercise.kind === 'generic_template' && <span className="text-[#8A5A2B]"> · 粗估</span>}
                    {exercise.category === 'cardio' && <span className="text-[#1B3449]"> · 有氧</span>}
                  </p>
                  <Check size={13} data-on={selected} className="check-icon pointer-events-none absolute right-2 top-2 t1" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label={`查看 ${exercise.name} 详情`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setInfoId((current) => (current === exercise.exerciseId ? null : exercise.exerciseId));
                    }}
                    className={`absolute bottom-2 right-1.5 rounded p-0.5 ${infoId === exercise.exerciseId ? 't1' : 'text-[#b9b4a9] hover:t1'}`}
                  >
                    <Info size={13} />
                  </button>
                </div>
                {infoId === exercise.exerciseId && <ExerciseInfo exercise={exercise} />}
              </div>
            );
          })}
          {visibleExercises.length === 0 && (
            <p className="col-span-2 px-2 py-4 text-xs t3">没有匹配的动作，换个关键词或标签试试。</p>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-3 border-t border-line pt-2.5" aria-label="已选动作与协同预览">
            <p className="text-xs font-medium t1">已选 {items.length} 个动作</p>
            <ul className="mt-1.5">
              {items.map((item, index) => (
                <li
                  key={`${item.exerciseId}-${index}`}
                  className="row-enter hairline-soft-b flex items-center gap-1.5 py-1.5"
                  style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
                >
                  <span className="min-w-0 flex-1 truncate text-[11px] t1">{item.name}</span>
                  <button
                    type="button"
                    aria-label={`${item.name} 强度：${INTENSITY_LABELS[item.intensity]}，点击切换`}
                    title="点击切换强度"
                    onClick={() => {
                      const next = INTENSITY_OPTIONS[(INTENSITY_OPTIONS.indexOf(item.intensity) + 1) % INTENSITY_OPTIONS.length];
                      setItems((current) => current.map((entry, i) => (i === index ? { ...entry, intensity: next } : entry)));
                    }}
                    className="shrink-0 rounded-full border border-line bg-panel px-2 py-0.5 text-[10px] t1 hover:border-[#202020]"
                  >
                    {INTENSITY_LABELS[item.intensity]}
                  </button>
                  <button
                    type="button"
                    aria-label={`移除 ${item.name}`}
                    onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                    className="rounded p-0.5 t3 hover:text-[#A84B3F]"
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
            {preview && (
              <div className="mt-2 text-[11px] leading-relaxed t2">
                <p>
                  <span className="t1">本次主练：</span>
                  {MUSCLES.filter(({ id }) => preview.load.primaryMuscles.has(id))
                    .map(({ id, name }) => `${name} +${preview.load.addedFatigue[id].toFixed(1)}`)
                    .join('、')}
                </p>
                <p className="mt-0.5">
                  <span className="t1">协同带到：</span>
                  {MUSCLES.filter(({ id }) => !preview.load.primaryMuscles.has(id) && preview.load.addedFatigue[id] > 0)
                    .map(({ id, name }) => `${name} +${preview.load.addedFatigue[id].toFixed(1)}`)
                    .join('、') || '无'}
                </p>
                {preview.risks.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-[#8A5E1F]">
                    {preview.risks.map((risk) => (
                      <li key={`${risk.pattern}-${risk.primaryMuscle}`}>· {risk.message}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-1 text-[10px] t3">人体图预览：亮蓝实线 = 主练，赭黄虚线 = 协同</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="hairline-t px-5 py-3">
        <div className="flex items-center gap-1.5" role="group" aria-label="统一强度">
          <span className="text-[11px] t3">统一强度</span>
          {INTENSITY_OPTIONS.map((intensity) => (
            <button
              key={intensity}
              type="button"
              aria-pressed={unifiedIntensity === intensity}
              onClick={() => {
                setUnifiedIntensity(intensity);
                setItems((current) => current.map((item) => ({ ...item, intensity })));
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                unifiedIntensity === intensity
                  ? 'border-[#202020] bg-[#202020] text-[#fbf9f6]'
                  : 'border-[#c9c4ba] t2 hover:border-[#202020]'
              }`}
            >
              {INTENSITY_LABELS[intensity]}
            </button>
          ))}
        </div>

        <div className="mt-2.5 flex items-center gap-2 text-[11px] t2">
          <span>时间：{timeLabel}</span>
          <button
            type="button"
            onClick={() => setTimeExpanded((expanded) => !expanded)}
            className="flex items-center gap-0.5 text-[#1B3449] hover:underline"
          >
            修改
            <ChevronDown size={11} className={`transition-transform ${timeExpanded ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <span className="t3">|</span>
          <button
            type="button"
            onClick={() => setNoteExpanded((expanded) => !expanded)}
            className="flex items-center gap-0.5 t2 hover:t1"
          >
            <Plus size={11} aria-hidden="true" />
            备注
          </button>
        </div>
        {timeExpanded && (
          <div className="fade-in mt-1.5 flex gap-1.5">
            <input
              type="datetime-local"
              value={timeValue ?? toDatetimeLocalValue(nowMs)}
              max={toDatetimeLocalValue(nowMs)}
              aria-label="训练发生时间"
              onChange={(event) => setTimeValue(event.target.value)}
              className="min-w-0 flex-1 rounded-md border border-line bg-panel px-2 py-1.5 text-[11px] t1"
            />
            <button
              type="button"
              onClick={() => setTimeValue(null)}
              className="btn-outline shrink-0"
            >
              设为刚刚
            </button>
          </div>
        )}
        {noteExpanded && (
          <input
            type="text"
            value={note}
            maxLength={80}
            placeholder="备注（可选），如：推日 / 练后有氧"
            aria-label="训练备注"
            onChange={(event) => setNote(event.target.value)}
            className="fade-in mt-1.5 w-full rounded-md border border-line bg-panel px-2 py-1.5 text-[11px] t1 placeholder:text-[#6E6D69]"
          />
        )}

        {error && (
          <p role="alert" className="fade-in mt-2 rounded-md border border-[#A84B3F]/40 bg-[#A84B3F]/[0.06] px-2.5 py-1.5 text-[11px] text-[#A84B3F]">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={items.length === 0}
          className="btn-primary mt-3 w-full py-2.5 disabled:cursor-not-allowed disabled:opacity-35"
        >
          保存本次训练
        </button>
      </div>
    </aside>
  );
}