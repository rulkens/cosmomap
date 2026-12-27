import { useCallback, useEffect, useRef } from 'react';
import type { DiscMark } from '../../../../../../src/@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../../../../src/@types/galaxy/edit/DiscProjection';
import type { createStructureDrag } from '../../../../../../src/utils/galaxy/structure/edit/createStructureDrag';

/**
 * Follows a press that took hold of something to its release, wherever the pointer goes. The
 * returned call starts it, `near` being where on the disc the hold began.
 */
export function useHeldPointer(
  drag: ReturnType<typeof createStructureDrag>,
  projection: DiscProjection,
): (near: DiscMark) => void {
  const latest = useRef(projection);
  useEffect(() => {
    latest.current = projection;
  });
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  return useCallback(
    (near: DiscMark) => {
      stop.current?.();
      let last = near;
      const move = (e: PointerEvent): void => {
        const at = latest.current.fromScreen(e.clientX, e.clientY, last);
        if (at) drag.point((last = at));
      };
      const up = (): void => {
        stop.current?.();
        drag.release();
      };
      stop.current = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        stop.current = null;
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    [drag],
  );
}
