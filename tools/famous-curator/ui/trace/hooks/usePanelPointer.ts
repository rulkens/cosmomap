import { useRef, type PointerEvent } from 'react';
import type { DiscMark } from '../../../../../src/@types/galaxy/edit/DiscMark';
import { useGhostPoint } from '../../../../../src/components/galaxy/StructureDrawing/hooks/useGhostPoint';
import type { TracePanelProps } from '../components/TracePanel/TracePanel';
import type { usePanelView } from './usePanelView';
import { HOME_MARK } from '../components/TracePanel/data/homeMark.constant';

/** The pointer over a panel: a drag pans, a click picks, a press near the line adds a point. */
export function usePanelPointer(
  panel: ReturnType<typeof usePanelView>,
  { frame, line, drag, onClickAt }: TracePanelProps,
) {
  const pan = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const ghost = useGhostPoint(line, frame, panel.px);

  const pointAt = (e: PointerEvent): DiscMark => {
    const at = panel.toFrame(e.clientX, e.clientY);
    return frame.fromScreen(at.x, at.y, HOME_MARK);
  };

  const handlers = {
    onPointerDownCapture: (e: PointerEvent): void => {
      if (e.button !== 0) return;
      const at = panel.toFrame(e.clientX, e.clientY);
      const hit = ghost.track(at.x, at.y, e.target);
      if (hit === null) return;
      // Neither a pick of what lies under it nor a pan.
      e.stopPropagation();
      ghost.hide();
      drag.pressLine(hit, frame.fromScreen(at.x, at.y, HOME_MARK), e.shiftKey);
    },
    onPointerLeave: ghost.hide,
    onPointerDown: (e: PointerEvent): void => {
      // Only the main button pans, places a draft point or picks.
      if (e.button !== 0) return;
      pan.current = { x: e.clientX, y: e.clientY, moved: false };
    },
    onPointerMove: (e: PointerEvent): void => {
      drag.point(pointAt(e));
      if (e.buttons & 1) ghost.hide();
      else {
        const at = panel.toFrame(e.clientX, e.clientY);
        ghost.track(at.x, at.y, e.target);
      }
      const from = pan.current;
      if (!from || !(e.buttons & 1)) return;
      if (!from.moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 4) return;
      panel.panBy(e.clientX - from.x, e.clientY - from.y);
      pan.current = { x: e.clientX, y: e.clientY, moved: true };
    },
    onPointerUp: (e: PointerEvent): void => {
      if (pan.current && !pan.current.moved) {
        const on = (e.target as Element).closest<SVGElement>('[data-curve-id]');
        onClickAt(pointAt(e), on?.dataset.curveId ?? null);
      }
      pan.current = null;
      drag.release();
    },
  };

  return { ghost: ghost.circle, handlers };
}
