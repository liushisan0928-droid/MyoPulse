import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = '取消',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [render, setRender] = useState(open);
  const [closing, setClosing] = useState(false);

  // 退出动画：关闭后保留 130ms 播 dialog-out/fade-out，再卸载
  useEffect(() => {
    if (open) {
      setRender(true);
      setClosing(false);
      return;
    }
    setClosing(true);
    const timer = window.setTimeout(() => {
      setRender(false);
      setClosing(false);
    }, 130);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open || !render) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, render, onCancel]);

  if (!render) return null;

  return (
    <div
      className="dialog-overlay fixed inset-0 z-[80] flex items-center justify-center bg-[#202020]/30 px-4"
      data-closing={closing}
      onMouseDown={(event) => { if (!closing && event.target === event.currentTarget) onCancel(); }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        data-closing={closing}
        className="dialog-card w-full max-w-md rounded-xl border border-line bg-panel p-6 shadow-xl"
      >
        <h2 className="serif text-[26px] t1">{title}</h2>
        <div className="mt-3 text-[13px] leading-[1.8] t2">{children}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="btn-outline px-4 py-2"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              danger
                ? 'bg-[#A84B3F] text-[#fbf9f6] hover:bg-[#93402F]'
                : 'bg-[#202020] text-[#fbf9f6] hover:bg-[#3a3833]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}