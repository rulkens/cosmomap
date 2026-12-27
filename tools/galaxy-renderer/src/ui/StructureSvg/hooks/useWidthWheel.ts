import { useEffect, useRef } from 'react';
import { wheelWidthFactor } from '../../../../../../src/utils/input/wheelWidthFactor';
import { createWheelGesture } from '../../../../../../src/utils/input/createWheelGesture';

/** A scroll that began over a point widens it until the wheel rests; any other stays the camera's. */
export function useWidthWheel(
  onWidth: (node: number, factor: number) => void,
  onEnd: () => void,
): void {
  const latest = useRef({ onWidth, onEnd });
  useEffect(() => {
    latest.current = { onWidth, onEnd };
  });

  useEffect(() => {
    const gesture = createWheelGesture<number>(() => latest.current.onEnd());
    const wheel = (e: WheelEvent): void => {
      const point = (e.target as Element).closest?.<SVGElement>('[data-point]');
      const held = gesture.step(e.ctrlKey, point ? Number(point.dataset.point) : null);
      if (held === null) return;
      e.preventDefault();
      e.stopPropagation();
      latest.current.onWidth(held, wheelWidthFactor(e.deltaY, e.deltaMode));
    };
    window.addEventListener('wheel', wheel, { capture: true, passive: false });
    return () => {
      window.removeEventListener('wheel', wheel, { capture: true });
      gesture.stop();
    };
  }, []);
}
