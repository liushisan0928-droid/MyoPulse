import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

interface IndicatorState {
  transform: string;
  width: number;
  ready: boolean;
}

/**
 * 滑动指示器：测量容器内 [data-active="true"] 子元素的位置/宽度，
 * 以 transform+width 200ms 屏内移动曲线过渡（Linear 式滑动下划线/胶囊）。
 * 容器需 position:relative；子元素 offsetLeft 相对容器计量。
 */
export function useSlideIndicator<T extends HTMLElement = HTMLElement>(activeKey: string | number): {
  containerRef: RefObject<T>;
  indicatorStyle: CSSProperties;
} {
  const containerRef = useRef<T>(null);
  const [state, setState] = useState<IndicatorState>({ transform: 'translateX(0)', width: 0, ready: false });

  useLayoutEffect(() => {
    const measure = () => {
      const container = containerRef.current;
      if (!container) return;
      const active = container.querySelector<HTMLElement>('[data-active="true"]');
      if (!active) {
        setState((current) => ({ ...current, ready: false }));
        return;
      }
      setState({ transform: `translateX(${active.offsetLeft}px)`, width: active.offsetWidth, ready: true });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [activeKey]);

  return {
    containerRef,
    indicatorStyle: { transform: state.transform, width: state.width, opacity: state.ready ? 1 : 0 },
  };
}