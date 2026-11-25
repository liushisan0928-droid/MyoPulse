import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { exportBackupJson, parseBackupJson } from '../lib/storage';
import type { MuscleId, PersistedState, WorkoutSession } from '../types/myopulse';
import ConfirmDialog from './ConfirmDialog';
import CoverageMatrix from './CoverageMatrix';
import { INTENSITY_LABELS, formatDate, formatTime } from './labels';

interface TrainingCalendarProps {
  sessions: WorkoutSession[];
  realNowMs: number;
  clock: () => number;
  isDemo: boolean;
  liveState: PersistedState;
  ignored: MuscleId[];
  selectedDay: string | null;
  onSelectedDayChange: (day: string | null) => void;
  onToggleIgnored: (muscleId: MuscleId) => void;
  onDelete: (sessionId: string) => void;
  onRepeat: (session: WorkoutSession) => void;
  onBackfillDay: (day: string) => void;
  onImportBackup: (json: string) => boolean;
}

type SessionCategory = 'strength' | 'cardio' | 'mixed';

const CATEGORY_DOTS: { id: SessionCategory; label: string; color: string }[] = [
  { id: 'strength', label: '力量', color: '#5C6F5D' },
  { id: 'cardio', label: '有氧', color: '#1B3449' },
  { id: 'mixed', label: '混合', color: '#B07A2E' },
];

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

function dayKeyOf(ms: number): string {
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function categorize(session: WorkoutSession): SessionCategory {
  const hasCardio = session.exercises.some((item) => item.category === 'cardio');
  const hasStrength = session.exercises.some((item) => item.category === 'strength');
  if (hasCardio && hasStrength) return 'mixed';
  return hasCardio ? 'cardio' : 'strength';
}

/** 训练日历：月度打卡日历 + 日期筛选历史流 + 再练一次 + JSON 备份 + 覆盖矩阵。 */
export default function TrainingCalendar({
  sessions,
  realNowMs,
  clock,
  isDemo,
  liveState,
  ignored,
  selectedDay,
  onSelectedDayChange,
  onToggleIgnored,
  onDelete,
  onRepeat,
  onBackfillDay,
  onImportBackup,
}: TrainingCalendarProps) {
  const today = new Date(realNowMs);
  const [monthCursor, setMonthCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [pendingDelete, setPendingDelete] = useState<WorkoutSession | null>(null);
  const [pendingImport, setPendingImport] = useState<{ json: string; sessionCount: number } | null>(null);
  const [backupMessage, setBackupMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const session of sessions) {
      const key = dayKeyOf(session.performedAt);
      const list = map.get(key);
      if (list) list.push(session);
      else map.set(key, [session]);
    }
    return map;
  }, [sessions]);

  const calendarCells = useMemo(() => {
    const first = new Date(monthCursor.year, monthCursor.month, 1);
    const offset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const cells: (string | null)[] = Array.from({ length: offset }, () => null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(dayKeyOf(new Date(monthCursor.year, monthCursor.month, day).getTime()));
    }
    return cells;
  }, [monthCursor]);

  const todayKey = dayKeyOf(realNowMs);
  const padDate = (value: string): [number, number] => {
    const parts = value.split('-').map(Number);
    return [parts[1] ?? 0, parts[2] ?? 0];
  };

  const isCurrentMonth = monthCursor.year === today.getFullYear() && monthCursor.month === today.getMonth();

  const shiftMonth = (delta: number) => {
    setMonthCursor((current) => {
      const date = new Date(current.year, current.month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };

  const visibleSessions = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => b.performedAt - a.performedAt);
    return selectedDay ? sorted.filter((session) => dayKeyOf(session.performedAt) === selectedDay) : sorted;
  }, [sessions, selectedDay]);

  const groupedHistory = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const session of visibleSessions) {
      const key = formatDate(session.performedAt);
      const list = map.get(key);
      if (list) list.push(session);
      else map.set(key, [session]);
    }
    return [...map.entries()];
  }, [visibleSessions]);

  const handleExport = () => {
    const json = exportBackupJson(liveState, clock());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `myopulse-backup-${new Date(clock()).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ kind: 'ok', text: '已导出完整备份。' });
  };

  const handleFile = async (file: File) => {
    setBackupMessage(null);
    const text = await file.text();
    const parsed = parseBackupJson(text, clock());
    if (!parsed.ok || !parsed.value) {
      setBackupMessage({ kind: 'error', text: `备份校验失败：${parsed.errors.join('；')}` });
      return;
    }
    setPendingImport({ json: text, sessionCount: parsed.value.data.workoutSessions.length });
  };

  return (
    <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <section aria-label="月度训练日历">
          <div className="hairline-ink-b flex items-center gap-2 pb-2">
            <h2 className="serif text-[26px] t1">
              {monthCursor.year} 年 {monthCursor.month + 1} 月
            </h2>
            <div className="ml-auto flex items-center gap-1">
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={() => { setMonthCursor({ year: today.getFullYear(), month: today.getMonth() }); onSelectedDayChange(null); }}
                  className="btn-ghost"
                >
                  回到本月
                </button>
              )}
              <button type="button" aria-label="上个月" onClick={() => shiftMonth(-1)} className="btn-ghost">
                <ChevronLeft size={15} />
              </button>
              <button type="button" aria-label="下个月" onClick={() => shiftMonth(1)} className="btn-ghost">
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] t3">
            {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {calendarCells.map((key, index) => {
              if (key === null) return <span key={`blank-${index}`} className="min-h-[46px]" />;
              const daySessions = sessionsByDay.get(key) ?? [];
              const categories = [...new Set(daySessions.map(categorize))];
              const dayNumber = Number(key.slice(8));
              const isSelected = selectedDay === key;
              const isToday = key === todayKey;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${key}，${daySessions.length} 条训练`}
                  onClick={() => onSelectedDayChange(selectedDay === key ? null : key)}
                  className={`flex min-h-[46px] flex-col items-center rounded-md border py-1.5 transition-colors ${
                    isSelected
                      ? 'border-[#202020] bg-[#ECE6DC]'
                      : isToday
                        ? 'border-[#c9c4ba] bg-transparent'
                        : 'border-transparent hover:border-[#c9c4ba]'
                  }`}
                >
                  <span className={`mono text-xs ${isToday ? 'font-semibold t1' : 't2'}`}>{dayNumber}</span>
                  <span className="mt-1 flex h-1.5 items-center gap-0.5">
                    {categories.map((category) => (
                      <span
                        key={category}
                        title={CATEGORY_DOTS.find((item) => item.id === category)?.label}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_DOTS.find((item) => item.id === category)?.color }}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] t3">
            {CATEGORY_DOTS.map(({ id, label, color }) => (
              <span key={id} className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                {label}
              </span>
            ))}
            <span className="ml-auto">点击日期筛选当天记录，再点取消</span>
          </div>
        </section>

        <section aria-label="历史训练记录" className="hairline-t pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="serif text-[24px] t1">历史记录</h2>
            <span className="text-[11px] t3">
              {selectedDay ? `${selectedDay} · ${visibleSessions.length} 条` : `共 ${sessions.length} 条`}
            </span>
            {selectedDay && selectedDay <= todayKey && (() => {
              const [month, day] = padDate(selectedDay);
              return (
                <button type="button" onClick={() => onBackfillDay(selectedDay)} className="btn-primary text-xs">
                  {selectedDay === todayKey ? '+ 记录今日训练' : `+ 补录 ${month}月${day}日 训练`}
                </button>
              );
            })()}
            {selectedDay && selectedDay > todayKey && (
              <span className="text-[11px] t3">未来日期暂不支持记录</span>
            )}
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                disabled={isDemo}
                onClick={handleExport}
                className="btn-outline disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Download size={12} aria-hidden="true" />
                导出
              </button>
              <button
                type="button"
                disabled={isDemo}
                onClick={() => fileRef.current?.click()}
                className="btn-outline disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Upload size={12} aria-hidden="true" />
                导入
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="选择备份文件"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleFile(file);
                  event.target.value = '';
                }}
              />
            </div>
          </div>
          {isDemo && <p className="mt-1 text-[11px] text-[#43568F]">演示模式已禁用导出与导入，避免演示数据被误当成真实备份。</p>}
          {backupMessage && (
            <p role="status" className={`mt-1 text-[11px] ${backupMessage.kind === 'ok' ? 'text-[#5C6F5D]' : 'text-[#A84B3F]'}`}>
              {backupMessage.text}
            </p>
          )}

          {groupedHistory.length === 0 ? (
            <p className="mt-4 rounded-md border border-dashed border-[#c9c4ba] px-3 py-6 text-center text-xs t3">
              {selectedDay ? '当天没有训练记录。' : '暂无训练记录，点击右上角「+ 记录训练」开始。'}
            </p>
          ) : (
            <div className="mt-3 max-h-[520px] space-y-4 overflow-y-auto pr-1">
              {groupedHistory.map(([date, dateSessions]) => (
                <div key={date}>
                  <p className="text-xs font-medium t3">{date}</p>
                  <ul className="mt-1.5">
                    {dateSessions.map((session) => (
                      <li key={session.id} className="hairline-soft-b py-2.5" data-session-id={session.id}>
                        <div className="flex items-center gap-2">
                          <span className="mono text-xs t1">{formatTime(session.performedAt)}</span>
                          {session.note && <span className="min-w-0 flex-1 truncate text-xs t3">{session.note}</span>}
                          <div className="ml-auto flex shrink-0 items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => onRepeat(session)}
                              className="flex items-center gap-1 text-[11px] text-[#1B3449] hover:underline"
                            >
                              <RotateCcw size={11} aria-hidden="true" />
                              再练一次
                            </button>
                            <button
                              type="button"
                              aria-label={`删除 ${formatTime(session.performedAt)} 的训练`}
                              onClick={() => setPendingDelete(session)}
                              className="flex items-center gap-1 text-[11px] t3 hover:text-[#A84B3F]"
                            >
                              <Trash2 size={11} aria-hidden="true" />
                              删除
                            </button>
                          </div>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                          {session.exercises.map((exercise, index) => (
                            <span key={`${exercise.exerciseId}-${index}`} className="text-[11px] t2">
                              {exercise.name}
                              <span className="ml-1 t3">{INTENSITY_LABELS[exercise.intensity]}</span>
                            </span>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <CoverageMatrix
        sessions={sessions}
        realNowMs={realNowMs}
        ignored={ignored}
        onToggleIgnored={onToggleIgnored}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除这条训练记录？"
        confirmLabel="确认删除"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) onDelete(pendingDelete.id);
          setPendingDelete(null);
        }}
      >
        <p>
          将删除 {pendingDelete ? formatDate(pendingDelete.performedAt) : ''} {pendingDelete ? formatTime(pendingDelete.performedAt) : ''} 的
          训练（{pendingDelete?.exercises.length ?? 0} 个动作）。删除后所有视图会按剩余记录全量重放更新，此操作不可撤销。
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={pendingImport !== null}
        title="确认整体替换当前数据？"
        confirmLabel="确认导入并替换"
        danger
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (!pendingImport) return;
          const ok = onImportBackup(pendingImport.json);
          setBackupMessage(ok
            ? { kind: 'ok', text: '导入成功，当前数据已整体替换。' }
            : { kind: 'error', text: '导入失败，已回滚并保持原数据不变。' });
          setPendingImport(null);
        }}
      >
        <p>
          备份包含 {pendingImport?.sessionCount ?? 0} 条训练记录。导入不做合并：确认后将整体替换当前的训练记录、生活情景与暂不关注列表。
        </p>
      </ConfirmDialog>
    </div>
  );
}