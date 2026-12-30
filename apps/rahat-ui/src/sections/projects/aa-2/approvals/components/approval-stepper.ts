import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

export const STEP_MIN_WIDTH = 112;

const MIN_STEPS_PER_WRAPPED_ROW = 4;

// Steps per row for a stepper of this width; 0 means show the layers as a list.
export const stepsPerRow = (width: number, layerCount: number): number => {
  const fit = Math.floor(width / STEP_MIN_WIDTH);
  if (layerCount === 0 || fit < 1) return 0;
  if (fit >= layerCount) return layerCount;
  if (fit < MIN_STEPS_PER_WRAPPED_ROW) return 0;
  return Math.ceil(layerCount / Math.ceil(layerCount / fit));
};

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function useElementWidth<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null);
  const [width, setWidth] = useState(0);

  useIsomorphicLayoutEffect(() => {
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  const ref = useCallback((node: T | null) => setElement(node), []);
  return [ref, width] as const;
}
