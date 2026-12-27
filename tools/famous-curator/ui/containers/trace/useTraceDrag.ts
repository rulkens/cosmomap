import { useEffect, useState } from 'react';
import { useTraceStore } from '../../store/hooks';
import { createTraceDrag } from '../../trace/utils/createTraceDrag';

/** The view's one drag, released wherever the pointer comes up. */
export function useTraceDrag(): ReturnType<typeof createTraceDrag> {
  const store = useTraceStore();
  const [drag] = useState(() => createTraceDrag(store));
  useEffect(() => {
    window.addEventListener('pointerup', drag.release);
    return () => window.removeEventListener('pointerup', drag.release);
  }, [drag]);
  return drag;
}
