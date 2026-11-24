import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { exportBackupJson, parseBackupJson } from '../lib/storage';
import type { PersistedState } from '../types/myopulse';
import ConfirmDialog from './ConfirmDialog';

interface BackupPanelProps {
  isDemo: boolean;
  liveState: PersistedState;
  clock: () => number;
  /** 整体替换导入；返回是否成功（失败已由存储层回滚）。 */
  onImport: (json: string) => boolean;
}

/** JSON 备份区：仅 live 模式可用；导入先完整校验，用户确认后整体替换，失败自动回滚。 */
export default function BackupPanel({ isDemo, liveState, clock, onImport }: BackupPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<{ json: string; sessionCount: number } | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const handleExport = () => {
    const json = exportBackupJson(liveState, clock());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const stamp = new Date(clock()).toISOString().slice(0, 16).replace(/[:T]/g, '-');
    anchor.href = url;
    anchor.download = `myopulse-backup-${stamp}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage({ kind: 'ok', text: '已导出完整备份（训练记录 + 生活情景 + 暂不关注列表）。' });
  };

  const handleFile = async (file: File) => {
    setMessage(null);
    const text = await file.text();
    const parsed = parseBackupJson(text, clock());
    if (!parsed.ok || !parsed.value) {
      setMessage({ kind: 'error', text: `备份校验失败：${parsed.errors.join('；')}` });
      return;
    }
    setPendingImport({ json: text, sessionCount: parsed.value.data.workoutSessions.length });
  };

  return (
    <section aria-label="JSON 备份" className="panel p-4">
      <h2 className="text-sm font-semibold text-slate-200">JSON 备份与恢复</h2>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
        导出包含训练记录、生活情景与暂不关注列表的完整备份；导入经完整校验并确认后整体替换当前数据，任一写入失败会自动回滚。
        {isDemo && <span className="text-sky-300"> 演示模式已禁用导出与导入，避免演示数据被误当成真实备份。</span>}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isDemo}
          onClick={handleExport}
          className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs text-slate-200 hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Download size={13} aria-hidden="true" />
          导出备份 JSON
        </button>
        <button
          type="button"
          disabled={isDemo}
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs text-slate-200 hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Upload size={13} aria-hidden="true" />
          导入备份 JSON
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
        {message && (
          <p role="status" className={`text-xs ${message.kind === 'ok' ? 'text-emerald-300' : 'text-red-300'}`}>
            {message.text}
          </p>
        )}
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="确认整体替换当前数据？"
        confirmLabel="确认导入并替换"
        danger
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (!pendingImport) return;
          const ok = onImport(pendingImport.json);
          setMessage(ok
            ? { kind: 'ok', text: '导入成功，当前数据已整体替换。' }
            : { kind: 'error', text: '导入失败，已回滚并保持原数据不变。' });
          setPendingImport(null);
        }}
      >
        <p>
          备份包含 {pendingImport?.sessionCount ?? 0} 条训练记录。导入不做合并：确认后将整体替换当前的训练记录、生活情景与暂不关注列表。
        </p>
      </ConfirmDialog>
    </section>
  );
}