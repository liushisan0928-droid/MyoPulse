import { useEffect, useRef, useState } from 'react';

/**
 * 数字 count-up：离散变化时 300ms ease-out 补间（Oura/Whoop 分数仪式感）。
 * enabled=false（推演播放/拖尺中）直接落值，避免 80ms/步的补间拖影。
 */
export function useCountUp(target: number, enabled: boolean, duration = 300): number {
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      displayRef.current = target;
      setDisplay(target);
      return;
    }
    const from = displayRef.current;
    if (from === target) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = Math.round(from + (target - from) * eased);
      displayRef.current = value;
      setDisplay(value);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, enabled, duration]);

  return display;
}