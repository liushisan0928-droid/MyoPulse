import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { EXERCISES, EXERCISE_BY_ID, snapshotExercise } from '../data/exercises';
import { BODY_REGIONS, MUSCLES, MUSCLE_BY_ID } from '../data/muscles';
import { calculateGroupLoad, simulateBodyState } from '../engine/simulator';
import { getTrainingDecision } from '../engine/decision';
import { validateSessionComposition, validateWorkoutSession } from '../engine/validation';
import type {
  BodyRegion,
  ExerciseDefinition,
  Intensity,
  LifestyleScenario,
  LoggedExercise,
  MuscleId,
  WorkoutSession,
} from '../types/myopulse';
import { INTENSITY_LABELS, toDatetimeLocalValue } from './labels';

export interface RecordPrefill {
  exerciseId?: string;
  muscleId?: MuscleId;
  token: number;
}

interface SessionFormProps {
  nowMs: number;
  clock: () => number;
  isDemo: boolean;
  prefill: RecordPrefill | null;
  activeSessions: WorkoutSession[];
  activeScenario: LifestyleScenario;
  /** 返回是否已可靠接收（live 持久化成功或 demo 内存成功）；失败时表单保留以便重试。 */
  onSave: (session: WorkoutSession) => boolean;
}

const INTENSITY_OPTIONS: Intensity[] = ['low', 'medium', 'high'];

function createSessionId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `session_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function exerciseMatchesRegion(exercise: ExerciseDefinition, region: BodyRegion): boolean {
  const muscleIds = new Set([
    ...Object.keys(exercise.primaryWeights),
    ...Object.keys(exercise.secondaryWeights),
  ]);
  return BODY_REGIONS.find((item) => item.id === region)?.muscleIds.some((id) => muscleIds.has(id)) ?? false;
}

function ExerciseExplanation({ exercise }: { exercise: ExerciseDefinition }) {
  const primary = Object.entries(exercise.primaryWeights).filter(([, weight]) => weight > 0);
  const secondary = Object.entries(exercise.secondaryWeights).filter(([, weight]) => weight > 0);
  return (
    <div className="rounded-lg border border-line bg-ink/40 p-3 text-xs leading-relaxed">
      <p className="font-medium text-slate-200">
        {exercise.name}
        {exercise.kind === 'generic_template' && (
          <span className="ml-2 rounded border border-amber-500/40 px-1 py-0.5 text-[10px] text-amber-300">粗估模板 · 估算较粗</span>
        )}
      </p>
      <p className="mt-1.5 text-slate-400">
        <span className="text-slate-300">主要练到：</span>
        {primary.map(([id, weight]) => `${MUSCLE_BY_ID[id as MuscleId].name} ${weight.toFixed(2)}`).join('、')}
      </p>
      <p className="mt-1 text-slate-400">
        <span className="text-slate-300">也会带到：</span>
        {secondary.length > 0
          ? secondary.map(([id, weight]) => `${MUSCLE_BY_ID[id as MuscleId].name} ${weight.toFixed(2)}`).join('、')
          : '无'}
      </p>
      <p className="mt-1 text-slate-500">
        <span className="text-slate-400">稳定与说明：</span>
        {exercise.stabilizerNotes.join('；')}（仅教育说明，不计疲劳）
      </p>
    </div>
  );
}

export default function SessionForm({
  nowMs,
  clock,
  isDemo,
  prefill,
  activeSessions,
  activeScenario,
  onSave,
}: SessionFormProps) {
  const [draftId, setDraftId] = useState<string | null>(null);
  const [performedAtValue, setPerformedAtValue] = useState(() => toDatetimeLocalValue(nowMs));
  const [note, setNote] = useState('');
  const [items, setItems] = useState<LoggedExercise[]>([]);
  const [unifiedIntensity, setUnifiedIntensity] = useState<Intensity>('medium');
  const [searchText, setSearchText] = useState('');
  const [regionFilter, setRegionFilter] = useState<BodyRegion | 'all'>('all');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedTip, setSavedTip] = useState(false);

  const resetForm = () => {
    setDraftId(null);
    setItems([]);
    setNote('');
    setPerformedAtValue(toDatetimeLocalValue(clock()));
    setFocusedId(null);
    setError(null);
  };

  const tryAdd = (definition: ExerciseDefinition) => {
    const candidate = snapshotExercise(definition, unifiedIntensity);
    const check = validateSessionComposition([...items, candidate]);
    if (!check.valid) {
      setError(check.errors.join('；'));
      return;
    }
    // 函数式更新内去重：StrictMode 双调用或快速连点不会产生重复动作
    setItems((current) =>
      current.some((item) => item.exerciseId === definition.exerciseId)
        ? current
        : [...current, candidate],
    );
    setDraftId((current) => current ?? createSessionId());
    setFocusedId(definition.exerciseId);
    setError(null);
    setSavedTip(false);
  };

  const lastPrefillToken = useRef<number | null>(null);
  useEffect(() => {
    if (!prefill || prefill.token === lastPrefillToken.current) return;
    lastPrefillToken.current = prefill.token;
    if (prefill.exerciseId) {
      const definition = EXERCISE_BY_ID[prefill.exerciseId];
      if (definition) tryAdd(definition);
    } else if (prefill.muscleId) {
      setRegionFilter(MUSCLE_BY_ID[prefill.muscleId].region);
    }
    // 仅在带入令牌变化时执行一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.token]);

  const filteredExercises = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return EXERCISES.filter((exercise) => {
      if (regionFilter !== 'all' && !exerciseMatchesRegion(exercise, regionFilter)) return false;
      if (!keyword) return true;
      return (
        exercise.name.toLowerCase().includes(keyword)
        || exercise.aliases.some((alias) => alias.toLowerCase().includes(keyword))
      );
    });
  }, [searchText, regionFilter]);

  const performedAtMs = Date.parse(performedAtValue);
  const timeValid = Number.isFinite(performedAtMs) && performedAtMs <= nowMs;

  const preview = useMemo(() => {
    if (items.length === 0) return null;
    const safePerformedAt = Number.isFinite(performedAtMs) ? Math.min(performedAtMs, nowMs) : nowMs;
    const load = calculateGroupLoad({ performedAt: safePerformedAt, sessionIds: ['draft'], exercises: items });
    const draftSession: WorkoutSession = {
      id: draftId ?? 'draft',
      performedAt: safePerformedAt,
      createdAt: nowMs,
      exercises: items,
      schemaVersion: 3,
    };
    const simulation = simulateBodyState([...activeSessions, draftSession], activeScenario, nowMs, 0);
    const decision = getTrainingDecision(simulation, activeScenario);
    return { load, readiness: simulation.readinessScore, risks: decision.synergyRisks };
  }, [items, performedAtMs, nowMs, activeSessions, activeScenario, draftId]);

  const handleSave = () => {
    setSavedTip(false);
    // 保存时刻一次性采样，createdAt 与未来时间校验共用同一时间戳，避免锚点刷新间隙误判
    const saveNowMs = clock();
    if (items.length === 0) {
      setError('训练不能为空，请先添加至少一个动作。');
      return;
    }
    if (!Number.isFinite(performedAtMs)) {
      setError('请选择合法的训练日期与时间。');
      return;
    }
    if (performedAtMs > saveNowMs) {
      setError('训练时间不能晚于当前时间，禁止录入未来训练。');
      return;
    }
    const session: WorkoutSession = {
      id: draftId ?? createSessionId(),
      performedAt: performedAtMs,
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
    const accepted = onSave(session);
    if (accepted) {
      resetForm();
      setSavedTip(true);
    }
    // 失败时保留表单与草稿 ID，重试按同一 ID 覆盖写入，不会产生重复记录
  };

  const focusedExercise = focusedId ? EXERCISE_BY_ID[focusedId] : null;

  return (
    <section aria-label="动作录入表单" className="panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-slate-200">记录一次训练</h2>
        {isDemo && <span className="text-[11px] text-sky-300">演示模式：仅写入内存</span>}
        {savedTip && <span role="status" className="text-[11px] text-emerald-300">已保存到台账</span>}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor="performed-at" className="text-xs text-slate-400">训练发生时间（可补录过去，禁止未来）</label>
          <div className="mt-1 flex gap-1.5">
            <input
              id="performed-at"
              type="datetime-local"
              value={performedAtValue}
              max={toDatetimeLocalValue(nowMs)}
              onChange={(event) => setPerformedAtValue(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line bg-ink/60 px-2.5 py-1.5 text-xs text-slate-200"
            />
            <button
              type="button"
              onClick={() => setPerformedAtValue(toDatetimeLocalValue(clock()))}
              className="shrink-0 rounded-lg border border-line px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-600"
            >
              设为现在
            </button>
          </div>
          {!timeValid && performedAtValue !== '' && (
            <p className="mt-1 text-[11px] text-red-300">时间非法或晚于当前时间</p>
          )}
        </div>
        <div>
          <label htmlFor="session-note" className="text-xs text-slate-400">备注（可选）</label>
          <input
            id="session-note"
            type="text"
            value={note}
            maxLength={80}
            placeholder="例如：推日 / 练后有氧"
            onChange={(event) => setNote(event.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-ink/60 px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-600"
          />
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-line bg-ink/30 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="按名称或别名搜索动作，如：卧推 / 飞鸟 / RDL"
              aria-label="搜索动作"
              className="w-full rounded-lg border border-line bg-ink/60 py-1.5 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-600"
            />
          </div>
          <select
            value={regionFilter}
            onChange={(event) => setRegionFilter(event.target.value as BodyRegion | 'all')}
            aria-label="按部位筛选"
            className="rounded-lg border border-line bg-ink/60 px-2 py-1.5 text-xs text-slate-200"
          >
            <option value="all">全部部位</option>
            {BODY_REGIONS.map((region) => (
              <option key={region.id} value={region.id}>{region.name}</option>
            ))}
          </select>
        </div>

        <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1" aria-label="动作库搜索结果">
          {filteredExercises.map((exercise) => {
            const added = items.some((item) => item.exerciseId === exercise.exerciseId);
            return (
              <li key={exercise.exerciseId} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFocusedId(exercise.exerciseId)}
                  className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                    focusedId === exercise.exerciseId
                      ? 'border-slate-500 bg-slate-800/60 text-slate-100'
                      : 'border-line/70 bg-ink/40 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="font-medium">{exercise.name}</span>
                  <span className="ml-1.5 text-[10px] text-slate-500">
                    {exercise.category === 'cardio' ? '有氧' : '力量'}
                    {exercise.kind === 'generic_template' && ' · 粗估'}
                    {exercise.aliases.length > 0 && ` · ${exercise.aliases.join(' / ')}`}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={added}
                  onClick={() => tryAdd(exercise)}
                  aria-label={`添加 ${exercise.name}`}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/40 px-2 py-1.5 text-[11px] text-emerald-300 hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Plus size={11} aria-hidden="true" />
                  {added ? '已添加' : '添加'}
                </button>
              </li>
            );
          })}
          {filteredExercises.length === 0 && (
            <li className="px-2 py-3 text-xs text-slate-500">没有匹配的动作，换个关键词或部位试试。</li>
          )}
        </ul>

        {focusedExercise && (
          <div className="mt-2">
            <ExerciseExplanation exercise={focusedExercise} />
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">统一强度：</span>
        {INTENSITY_OPTIONS.map((intensity) => (
          <button
            key={intensity}
            type="button"
            aria-pressed={unifiedIntensity === intensity}
            onClick={() => {
              setUnifiedIntensity(intensity);
              setItems((current) => current.map((item) => ({ ...item, intensity })));
            }}
            className={`rounded-lg border px-2.5 py-1 text-xs ${
              unifiedIntensity === intensity
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                : 'border-line text-slate-400 hover:border-slate-600'
            }`}
          >
            {INTENSITY_LABELS[intensity]}
          </button>
        ))}
        <span className="text-[10px] text-slate-600">应用到全部动作，单个动作可再微调</span>
      </div>

      {items.length > 0 && (
        <ul className="mt-2 space-y-1.5" aria-label="本次训练动作组合">
          {items.map((item, index) => (
            <li key={`${item.exerciseId}-${index}`} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-ink/40 px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => setFocusedId(item.exerciseId)}
                className="min-w-0 flex-1 truncate text-left text-xs text-slate-200"
              >
                {item.name}
                {item.kind === 'generic_template' && <span className="ml-1 text-[10px] text-amber-300">（粗估）</span>}
              </button>
              <select
                value={item.intensity}
                aria-label={`${item.name} 强度`}
                onChange={(event) => {
                  const intensity = event.target.value as Intensity;
                  setItems((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, intensity } : entry));
                }}
                className="rounded border border-line bg-ink/60 px-1.5 py-1 text-[11px] text-slate-200"
              >
                {INTENSITY_OPTIONS.map((intensity) => (
                  <option key={intensity} value={intensity}>{INTENSITY_LABELS[intensity]}</option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`移除 ${item.name}`}
                onClick={() => setItems((current) => current.filter((_, entryIndex) => entryIndex !== index))}
                className="rounded p-1 text-slate-500 hover:text-red-300"
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {preview && (
        <div className="mt-3 rounded-lg border border-line bg-ink/40 p-3 text-xs leading-relaxed" aria-label="保存前汇总预览">
          <p className="font-medium text-slate-200">保存前汇总（同次训练边际递减后）</p>
          <p className="mt-1.5 text-slate-400">
            <span className="text-slate-300">本次主练：</span>
            {MUSCLES.filter(({ id }) => preview.load.primaryMuscles.has(id))
              .map(({ id, name }) => `${name} +${preview.load.addedFatigue[id].toFixed(1)}`)
              .join('、')}
          </p>
          <p className="mt-1 text-slate-400">
            <span className="text-slate-300">协同带到：</span>
            {MUSCLES.filter(({ id }) => !preview.load.primaryMuscles.has(id) && preview.load.addedFatigue[id] > 0)
              .map(({ id, name }) => `${name} +${preview.load.addedFatigue[id].toFixed(1)}`)
              .join('、') || '无'}
          </p>
          <p className="mt-1 text-slate-400">
            <span className="text-slate-300">保存后预计准备度：</span>
            <span className="font-mono text-slate-200">{preview.readiness}</span>
          </p>
          {preview.risks.length > 0 && (
            <div className="mt-1.5 text-amber-300">
              <p className="font-medium">协同风险预览：</p>
              <ul className="mt-0.5 space-y-0.5">
                {preview.risks.map((risk) => (
                  <li key={`${risk.pattern}-${risk.primaryMuscle}`}>· {risk.message}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
          {error}
        </p>
      )}

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={items.length === 0}
          className="rounded-lg bg-emerald-500/90 px-4 py-2 text-sm font-medium text-emerald-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-35"
        >
          保存本次训练
        </button>
        <button
          type="button"
          onClick={resetForm}
          className="rounded-lg border border-line px-3 py-2 text-xs text-slate-400 hover:border-slate-600"
        >
          清空表单
        </button>
      </div>
    </section>
  );
}