import { useEffect, type RefObject } from 'react';
import { createWheelGesture } from '../../../../../src/utils/input/createWheelGesture';
import { wheelWidthFactor } from '../../../../../src/utils/input/wheelWidthFactor';

/** The wheel over a panel: a point of the selected curve takes a width, anything else zooms. */
export function usePanelWheel(
  svg: RefObject<SVGSVGElement | null>,
  zoomAt: (clientX: number, clientY: number, deltaY: number) => void,
  onWidthScroll: (node: number, factor: number) => void,
  onWidthScrollEnd: () => void,
): void {
  useEffect(() => {
    const node = svg.current!;
    const gesture = createWheelGesture<number>(onWidthScrollEnd);
    // Not React's `onWheel`, which is passive and cannot stop the page scrolling.
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const point = (e.target as Element).closest<SVGElement>('[data-point]');
      const held = gesture.step(e.ctrlKey, point ? Number(point.dataset.point) : null);
      if (held !== null) {
        onWidthScroll(held, wheelWidthFactor(e.deltaY, e.deltaMode));
        return;
      }
      zoomAt(e.clientX, e.clientY, e.deltaY);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      node.removeEventListener('wheel', onWheel);
      gesture.stop();
    };
  }, [svg, zoomAt, onWidthScroll, onWidthScrollEnd]);
}
