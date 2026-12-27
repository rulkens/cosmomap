import { useEffect, useState } from 'react';
import type { GalaxyEngineHandle } from '../../../../@types/engine/GalaxyEngineHandle';
import type { ViewFrame } from '../../../../@types/structure/ViewFrame';

/** The engine's camera for the frame on screen; a new value only when it or the window changes. */
export function useViewFrame(
  getViewProj: GalaxyEngineHandle['getViewProj'] | null,
  active: boolean,
): ViewFrame | null {
  const [frame, setFrame] = useState<ViewFrame | null>(null);

  useEffect(() => {
    if (!getViewProj || !active) return;
    let request = 0;
    let last = '';
    const tick = (): void => {
      const viewProj = getViewProj();
      const { innerWidth: width, innerHeight: height } = window;
      const key = viewProj ? `${viewProj.join()},${width},${height}` : '';
      if (viewProj && key !== last) {
        last = key;
        setFrame({ viewProj: viewProj.slice(), width, height });
      }
      request = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(request);
  }, [getViewProj, active]);

  return active ? frame : null;
}
