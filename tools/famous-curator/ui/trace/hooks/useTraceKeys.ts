import { useCallback } from 'react';
import { useStructureKeys } from '../../../../galaxy-editor/components/StructureToolbar/hooks/useStructureKeys';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { strokeEnded } from '../../state/document/documentSlice';
import { selectDrawing } from '../../state/view/selectDrawing';
import { runTraceKey } from '../utils/runTraceKey';

export function useTraceKeys(session: TraceSession): void {
  const run = useCallback((e: KeyboardEvent) => runTraceKey(e, session), [session]);
  const canHide = useCallback(() => {
    const state = session.getState();
    return state.subject.subject !== null && !selectDrawing(state);
  }, [session]);
  const release = useCallback(() => {
    if (session.getState().document.stroke?.startsWith('key:')) session.dispatch(strokeEnded());
  }, [session]);
  useStructureKeys(run, canHide, release);
}
