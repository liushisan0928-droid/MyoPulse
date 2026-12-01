import { useEffect, useRef, useState } from 'react';
import { dismissToast, getToasts, subscribeToasts, type ToastItem } from '../lib/toast';

interface RenderToast extends ToastItem {
  mounted: boolean;
  removed: boolean;
  swipeX: number | null;
}

const LIFETIME = 3200;

const KIND_BG: Record<ToastItem['kind'], string> = {
  ok: 'bg-[#202020] border-[#3a3833]',
  warn: 'bg-[#8A5E1F] border-[#8A5E1F]',
  error: 'bg-[#A84B3F] border-[#A84B3F]',
};

/**
 * Sonner 式底部堆叠 toast：400ms ease 入场 translateY(100%)→0；
 * 甩出/超时移除 200ms ease-out；后卡 scale(1−0.05×层)；标签页隐藏时暂停计时。
 */
export default function Toaster() {
  const [items, setItems] = useState<RenderToast[]>([]);
  const [swipe, setSwipe] = useState<{ id: number; dx: number } | null>(null);
  const timers = useRef(new Map<number, { timer: number; deadline: number; remaining: number }>());
  const swipeRef = useRef<{ id: number; startX: number; startT: number } | null>(null);

  useEffect(() => subscribeToasts(() => {
    const store = getToasts();
    setItems((current) => {
      const next: RenderToast[] = store.map((entry) => {
        const existing = current.find((item) => item.id === entry.id);
        return existing ? { ...existing, ...entry } : { ...entry, mounted: false, removed: false, swipeX: null };
      });
      for (const item of current) {
        if (store.some((entry) => entry.id === item.id)) continue;
        if (!item.removed) {
          next.push({ ...item, removed: true });
          window.setTimeout(() => {
            setItems((cur) => cur.filter((entry) => entry.id !== item.id));
            timers.current.delete(item.id);
          }, 240);
        } else {
          next.push(item);
        }
      }
      return next;
    });
  }), []);

  // 入场：挂载后下一帧置 mounted，触发 400ms ease 过渡
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setItems((current) => current.map((item) => (item.mounted || item.removed ? item : { ...item, mounted: true })));
    });
    return () => cancelAnimationFrame(raf);
  }, [items.length]);

  // 计时：隐藏标签页暂停，恢复后续计
  useEffect(() => {
    for (const item of items) {
      if (item.removed || timers.current.has(item.id)) continue;
      const deadline = performance.now() + LIFETIME;
      const timer = window.setTimeout(() => dismissToast(item.id), LIFETIME);
      timers.current.set(item.id, { timer, deadline, remaining: LIFETIME });
    }
    const onVisibility = () => {
      const now = performance.now();
      for (const [id, entry] of timers.current) {
        window.clearTimeout(entry.timer);
        if (document.hidden) {
          entry.remaining = Math.max(0, entry.deadline - now);
        } else {
          entry.deadline = now + entry.remaining;
          entry.timer = window.setTimeout(() => dismissToast(id), entry.remaining);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [items]);

  useEffect(() => () => {
    for (const entry of timers.current.values()) window.clearTimeout(entry.timer);
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>, id: number) => {
    if (swipeRef.current) return;
    swipeRef.current = { id, startX: event.clientX, startT: performance.now() };
    event.currentTarget.setPointerCapture(event.pointerId);
    setSwipe({ id, dx: 0 });
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeRef.current;
    if (!state || state.id !== Number(event.currentTarget.dataset.toastId)) return;
    setSwipe({ id: state.id, dx: event.clientX - state.startX });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeRef.current;
    if (!state) return;
    swipeRef.current = null;
    if (event.type === 'pointercancel') {
      setSwipe(null);
      return;
    }
    const dx = event.clientX - state.startX;
    const velocity = Math.abs(dx) / Math.max(1, performance.now() - state.startT);
    if (Math.abs(dx) >= 60 || velocity > 0.4) {
      setItems((current) => current.map((item) => (item.id === state.id ? { ...item, swipeX: dx >= 0 ? 120 : -120 } : item)));
      dismissToast(state.id);
    }
    setSwipe(null);
  };

  const live = items.filter((item) => !item.removed);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-1/2 z-[95] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col items-stretch gap-2"
    >
      {items.map((item) => {
        const behind = live.length - 1 - live.findIndex((entry) => entry.id === item.id);
        const scale = Math.max(0.85, 1 - 0.05 * Math.max(0, behind));
        let transform = `scale(${scale})`;
        let opacity = Math.max(0.6, 1 - 0.15 * Math.max(0, behind));
        let transition = 'transform 400ms ease, opacity 400ms ease';
        if (swipe && swipe.id === item.id) {
          transform = `translateX(${swipe.dx}px)`;
          transition = 'none';
        } else if (!item.mounted) {
          transform = 'translateY(100%)';
          opacity = 0;
        } else if (item.removed) {
          transform = item.swipeX !== null ? `translateX(${item.swipeX}%)` : 'translateY(100%)';
          opacity = 0;
          transition = 'transform 200ms ease-out, opacity 200ms ease-out';
        }
        return (
          <div
            key={item.id}
            role="status"
            data-toast-id={item.id}
            onPointerDown={(event) => onPointerDown(event, item.id)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={`pointer-events-auto cursor-grab touch-none rounded-lg border px-4 py-2.5 text-xs leading-relaxed text-[#FBF9F6] shadow-lg ${KIND_BG[item.kind]}`}
            style={{ transform, opacity, transition, transformOrigin: 'bottom center' }}
          >
            {item.text}
          </div>
        );
      })}
    </div>
  );
}