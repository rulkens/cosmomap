import { runTraceKey } from '../../../../tools/famous-curator/ui/trace/utils/runTraceKey';
import type { TraceSession } from '../../../../tools/famous-curator/@types/trace/TraceSession';

/** One plain key, or `Undo`, as the trace view's keyboard sends it. */
export function pressKey(session: TraceSession, key: string): boolean {
  const undo = key === 'Undo';
  return runTraceKey(
    {
      key: undo ? 'z' : key,
      metaKey: undo,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
    },
    session,
  );
}
