import { useEffect, useMemo, useRef, useState } from 'react';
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

export interface DrawerRequest {
  token: number;
  exerciseId?: string;
  muscleId?: MuscleId;
  repeat?: LoggedExercise[];
}

interface QuickRecordDrawerProps {
  open: boolean;
  onClose: () => void;
  request: DrawerRequest | null;
  nowMs: number;
  clock: () => number;
  isDemo: boolean;
  activeSessions: WorkoutSession[];
  activeScenario: LifestyleScenario;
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
    <div className="col-span-2 rounded-lg border border-line bg-ink/60 p-2.5 text-[11px] leading-relaxed text-slate-400">
      <p className="text-slate-300">
        主要练到：{primary.map(([id, w]) => `${MUSCLE_BY_ID[id as MuscleId].name} ${w.toFixed(2)}`).join('、')}
      </p>
      <p className="mt-0.5">
        也会带到：{secondary.length > 0
          ? secondary.map(([id, w]) => `${MUSCLE_BY_ID[id as MuscleId].name} ${w.toFixed(2)}`).join('、')
          : '无'}
      </p>
      <p className="mt-0.5 text-slate-500">
        稳定与说明：{exercise.stabilizerNotes.join('；')}（仅教育说明，不计疲劳）
      </p>
    </div>
  );
}

/** 全局非遮挡式右侧快捷记录抽屉（UI-UX-SPEC v2.3.2 §2.3）。 */
export default function QuickRecordDrawer({
  open,
  onClose,
  request,
  nowMs,
  clock,
  isDemo,
  activeSessions,
  activeScenario,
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
  const [toast, setToast] = useState<string | null>(null);

  // 外部带入请求：每个令牌只处理一次（StrictMode 安全）
  const lastToken = useRef<number | null>(null);
  useEffect(() => {
    if (!request || request.token === lastToken.current) return;
    lastToken.current = request.token;
    if (request.repeat) {
      const copies = request.repeat.map((item) => ({ ...item, primaryWeights: { ...item.primaryWeights }, secondaryWeights: { ...item.secondaryWeights } }));
      const check = validateSessionComposition(copies);
      if (check.valid) {
        setItems(copies);
        setDraftId(createSessionId());
        setUnifiedIntensity(copies[0]?.intensity ?? 'medium');
        setTimeValue(null);
        setNote('');
        setError(null);
      }
    } else if (request.exerciseId) {
      const definition = EXERCISE_BY_ID[request.exerciseId];
      if (definition) tryAdd(definition);
    } else if (request.muscleId) {
      setTag(MUSCLE_BY_ID[request.muscleId].region);
    }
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

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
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
      setToast(`组合未加入：${check.errors[0]}`);
      return;
    }
    setItems(merged);
    setDraftId((current) => current ?? createSessionId());
    setError(null);
    setToast(`已加入「${combo.label}」`);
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
    ? new Date(performedAtMs).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
    : '刚刚';

  return (
    <aside
      aria-label="快捷记录抽屉"
      aria-hidden={!open}
      className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-panel shadow-2xl sm:w-[440px]"
      style={{
        transform: open ? 'translateX(0)' : 'translateX(100%)',
        visibility: open ? 'visible' : 'hidden',
        transition: 'transform 200ms ease, visibility 200ms',
      }}
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-100">记录训练</h2>
        {isDemo && <span className="text-[11px] text-sky-300">演示模式 · 仅写入内存</span>}
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭记录抽屉"
          className="ml-auto rounded-lg border border-line p-1.5 text-slate-400 hover:border-slate-600"
        >
          <X size={15} />
        </button>
      </div>

      {toast && (
        <p role="status" className="border-b border-line bg-ink/60 px-4 py-2 text-[11px] text-amber-200">{toast}</p>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="一键分化组合">
          {SPLIT_COMBOS.map((combo) => (
            <button
              key={combo.id}
              type="button"
              onClick={() => applyCombo(combo)}
              className="shrink-0 rounded-full border border-line bg-ink/50 px-3 py-1.5 text-xs text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
            >
              {combo.label}
            </button>
          ))}
        </div>

        <div className="relative mt-2">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索动作名称或别名"
            aria-label="搜索动作"
            className="w-full rounded-lg border border-line bg-ink/60 py-2 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-600"
          />
        </div>

        <div className="mt-2 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="部位标签">
          {QUICK_REGION_TAGS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tag === id}
              onClick={() => setTag(id)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] ${
                tag === id
                  ? 'bg-emerald-500/15 font-medium text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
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
                  className={`relative cursor-pointer rounded-lg border p-2.5 pr-7 ${
                    selected
                      ? 'border-emerald-500/60 bg-emerald-500/[0.08]'
                      : 'border-line bg-ink/40 hover:border-slate-600'
                  }`}
                >
                  <p className="text-xs font-medium leading-snug text-slate-100">{exercise.name}</p>
                  <p className="mt-1 text-[10px] leading-snug text-slate-500">
                    {primaryNames}
                    {exercise.kind === 'generic_template' && <span className="text-amber-300/80"> · 粗估</span>}
                    {exercise.category === 'cardio' && <span className="text-sky-300/80"> · 有氧</span>}
                  </p>
                  {selected && (
                    <Check size={13} className="absolute right-2 top-2 text-emerald-400" aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    aria-label={`查看 ${exercise.name} 详情`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setInfoId((current) => (current === exercise.exerciseId ? null : exercise.exerciseId));
                    }}
                    className={`absolute bottom-2 right-1.5 rounded p-0.5 ${infoId === exercise.exerciseId ? 'text-emerald-300' : 'text-slate-600 hover:text-slate-300'}`}
                  >
                    <Info size={13} />
                  </button>
                </div>
                {infoId === exercise.exerciseId && <ExerciseInfo exercise={exercise} />}
              </div>
            );
          })}
          {visibleExercises.length === 0 && (
            <p className="col-span-2 px-2 py-4 text-xs text-slate-500">没有匹配的动作，换个关键词或标签试试。</p>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-3 rounded-lg border border-line bg-ink/40 p-2.5" aria-label="已选动作与协同预览">
            <p className="text-xs font-medium text-slate-200">已选 {items.length} 个动作</p>
            <ul className="mt-1.5 space-y-1">
              {items.map((item, index) => (
                <li key={`${item.exerciseId}-${index}`} className="flex items-center gap-1.5">
                  <span className="min-w-0 flex-1 truncate text-[11px] text-slate-300">{item.name}</span>
                  <select
                    value={item.intensity}
                    aria-label={`${item.name} 强度`}
                    onChange={(event) => {
                      const intensity = event.target.value as Intensity;
                      setItems((current) => current.map((entry, i) => (i === index ? { ...entry, intensity } : entry)));
                    }}
                    className="rounded border border-line bg-ink/60 px-1 py-0.5 text-[10px] text-slate-200"
                  >
                    {INTENSITY_OPTIONS.map((intensity) => (
                      <option key={intensity} value={intensity}>{INTENSITY_LABELS[intensity]}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`移除 ${item.name}`}
                    onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                    className="rounded p-0.5 text-slate-500 hover:text-red-300"
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
            {preview && (
              <div className="mt-2 border-t border-line/60 pt-2 text-[11px] leading-relaxed text-slate-400">
                <p>
                  <span className="text-slate-300">本次主练：</span>
                  {MUSCLES.filter(({ id }) => preview.load.primaryMuscles.has(id))
                    .map(({ id, name }) => `${name} +${preview.load.addedFatigue[id].toFixed(1)}`)
                    .join('、')}
                </p>
                <p className="mt-0.5">
                  <span className="text-slate-300">协同带到：</span>
                  {MUSCLES.filter(({ id }) => !preview.load.primaryMuscles.has(id) && preview.load.addedFatigue[id] > 0)
                    .map(({ id, name }) => `${name} +${preview.load.addedFatigue[id].toFixed(1)}`)
                    .join('、') || '无'}
                </p>
                {preview.risks.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-amber-300">
                    {preview.risks.map((risk) => (
                      <li key={`${risk.pattern}-${risk.primaryMuscle}`}>· {risk.message}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-1 text-[10px] text-slate-600">人体图预览：亮青描边 = 主练，琥珀虚线 = 协同</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-line px-4 py-3">
        <div className="flex items-center gap-1.5" role="group" aria-label="统一强度">
          <span className="text-[11px] text-slate-500">统一强度</span>
          {INTENSITY_OPTIONS.map((intensity) => (
            <button
              key={intensity}
              type="button"
              aria-pressed={unifiedIntensity === intensity}
              onClick={() => {
                setUnifiedIntensity(intensity);
                setItems((current) => current.map((item) => ({ ...item, intensity })));
              }}
              className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                unifiedIntensity === intensity
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                  : 'border-line text-slate-400 hover:border-slate-600'
              }`}
            >
              {INTENSITY_LABELS[intensity]}
            </button>
          ))}
        </div>

        <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
          <span>时间：{timeLabel}</span>
          <button
            type="button"
            onClick={() => setTimeExpanded((expanded) => !expanded)}
            className="flex items-center gap-0.5 text-emerald-300 hover:text-emerald-200"
          >
            修改
            <ChevronDown size={11} className={timeExpanded ? 'rotate-180' : ''} aria-hidden="true" />
          </button>
          <span className="text-slate-700">|</span>
          <button
            type="button"
            onClick={() => setNoteExpanded((expanded) => !expanded)}
            className="flex items-center gap-0.5 text-slate-400 hover:text-slate-200"
          >
            <Plus size={11} aria-hidden="true" />
            备注
          </button>
        </div>
        {timeExpanded && (
          <div className="mt-1.5 flex gap-1.5">
            <input
              type="datetime-local"
              value={timeValue ?? toDatetimeLocalValue(nowMs)}
              max={toDatetimeLocalValue(nowMs)}
              aria-label="训练发生时间"
              onChange={(event) => setTimeValue(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line bg-ink/60 px-2 py-1.5 text-[11px] text-slate-200"
            />
            <button
              type="button"
              onClick={() => setTimeValue(null)}
              className="shrink-0 rounded-lg border border-line px-2 py-1.5 text-[11px] text-slate-300 hover:border-slate-600"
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
            className="mt-1.5 w-full rounded-lg border border-line bg-ink/60 px-2 py-1.5 text-[11px] text-slate-200 placeholder:text-slate-600"
          />
        )}

        {error && (
          <p role="alert" className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-200">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={items.length === 0}
          className="mt-2.5 w-full rounded-lg bg-emerald-500/90 py-2.5 text-sm font-medium text-emerald-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-35"
        >
          保存本次训练
        </button>
      </div>
    </aside>
  );
}