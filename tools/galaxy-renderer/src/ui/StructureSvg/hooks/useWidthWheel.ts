import { useEffect, useRef } from 'react';
import { wheelWidthFactor } from '../../../../../../src/utils/input/wheelWidthFactor';
import { createWheelGesture } from '../../../../../../src/utils/input/createWheelGesture';

/** A scroll that began over a point widens it until the wheel rests; any other stays the camera's. */
export function useWidthWheel(
  onWidth: (curve: string, node: number, factor: number) => void,
  onEnd: () => void,
): void {
  const latest = useRef({ onWidth, onEnd });
  useEffect(() => {
    latest.current = { onWidth, onEnd };
  });

  useEffect(() => {
    // Held by curve as well as number: momentum after another pick widens nothing.
    const gesture = createWheelGesture<{ curve: string; node: number }>(() =>
      latest.current.onEnd(),
    );
    const wheel = (e: WheelEvent): void => {
      const point = (e.target as Element).closest?.<SVGElement>('[data-point]');
      const under = point
        ? { curve: point.dataset.curveId!, node: Number(point.dataset.point) }
        : null;
      const held = gesture.step(e.ctrlKey, under);
      if (held === null) return;
      e.preventDefault();
      e.stopPropagation();
      latest.current.onWidth(held.curve, held.node, wheelWidthFactor(e.deltaY, e.deltaMode));
    };
    window.addEventListener('wheel', wheel, { capture: true, passive: false });
    return () => {
      window.removeEventListener('wheel', wheel, { capture: true });
      gesture.stop();
    };
  }, []);
}
