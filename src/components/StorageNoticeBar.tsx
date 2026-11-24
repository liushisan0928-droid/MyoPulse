import { AlertTriangle, X } from 'lucide-react';
import type { StorageNotice } from '../state/appState';

interface StorageNoticeBarProps {
  notice: StorageNotice;
  onDismiss: () => void;
}

/** 存储异常轻量提示条：写入失败 / 非持久化模式 / 数据损坏保护。 */
export default function StorageNoticeBar({ notice, onDismiss }: StorageNoticeBarProps) {
  const isError = notice.kind === 'error';
  return (
    <div
      role="alert"
      className={`border-b px-4 py-2 text-xs sm:px-6 ${
        isError
          ? 'border-red-500/30 bg-red-500/10 text-red-200'
          : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
      }`}
    >
      <div className="mx-auto flex max-w-[1400px] items-start gap-2">
        <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="flex-1 leading-relaxed">{notice.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="关闭提示"
          className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}