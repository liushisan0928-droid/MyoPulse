import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { WorkoutSession } from '../types/myopulse';
import ConfirmDialog from './ConfirmDialog';
import { INTENSITY_LABELS, formatDate, formatTime } from './labels';

interface TimelineProps {
  sessions: WorkoutSession[];
  onDelete: (sessionId: string) => void;
}

/** 历史训练时间线：按日期展示物理 session；修改 = 删除后重新录入。 */
export default function Timeline({ sessions, onDelete }: TimelineProps) {
  const [pendingDelete, setPendingDelete] = useState<WorkoutSession | null>(null);

  const byDate = new Map<string, WorkoutSession[]>();
  for (const session of [...sessions].sort((a, b) => b.performedAt - a.performedAt)) {
    const key = formatDate(session.performedAt);
    const list = byDate.get(key);
    if (list) list.push(session);
    else byDate.set(key, [session]);
  }

  return (
    <section aria-label="历史训练时间线" className="panel p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold text-slate-200">历史训练台账</h2>
        <span className="text-[11px] text-slate-500">共 {sessions.length} 条</span>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">本版不支持直接编辑：如需修改请删除后重新录入。</p>

      {sessions.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-line px-3 py-6 text-center text-xs text-slate-500">
          暂无训练记录。从左侧表单录入第一条训练。
        </p>
      ) : (
        <div className="mt-3 max-h-[520px] space-y-4 overflow-y-auto pr-1">
          {[...byDate.entries()].map(([date, dateSessions]) => (
            <div key={date}>
              <p className="text-xs font-medium text-slate-400">{date}</p>
              <ul className="mt-1.5 space-y-1.5">
                {dateSessions.map((session) => (
                  <li key={session.id} className="rounded-lg border border-line bg-ink/40 p-2.5" data-session-id={session.id}>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-300">{formatTime(session.performedAt)}</span>
                      {session.note && <span className="min-w-0 flex-1 truncate text-xs text-slate-400">{session.note}</span>}
                      <button
                        type="button"
                        aria-label={`删除 ${formatTime(session.performedAt)} 的训练`}
                        onClick={() => setPendingDelete(session)}
                        className="ml-auto flex shrink-0 items-center gap-1 rounded border border-line px-1.5 py-0.5 text-[11px] text-slate-500 hover:border-red-500/40 hover:text-red-300"
                      >
                        <Trash2 size={11} aria-hidden="true" />
                        删除
                      </button>
                    </div>
                    <ul className="mt-1.5 space-y-0.5">
                      {session.exercises.map((exercise, index) => (
                        <li key={`${exercise.exerciseId}-${index}`} className="flex items-center gap-2 text-[11px] text-slate-400">
                          <span className="min-w-0 flex-1 truncate">
                            {exercise.name}
                            {exercise.kind === 'generic_template' && <span className="text-amber-300/80">（粗估）</span>}
                          </span>
                          <span className="shrink-0 text-slate-500">{INTENSITY_LABELS[exercise.intensity]}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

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
    </section>
  );
}