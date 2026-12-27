import { createStructureDrag } from '../../../../../src/utils/galaxy/structure/edit/createStructureDrag';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { strokeCancelled, strokeEnded } from '../../state/document/documentSlice';
import { scrollEnded, selectionChanged } from '../../state/selection/selectionSlice';
import { createCursorStore } from './createCursorStore';
import { runStructureCommand } from './runStructureCommand';
import { structureSnapshotOf } from './structureSnapshotOf';

/** The pointer over either panel: the shared drag on the trace store, and the mirrored cursor. */
export function createTraceDrag(session: Pick<TraceSession, 'getState' | 'dispatch'>) {
  const cursor = createCursorStore();
  const { dispatch } = session;
  const drag = createStructureDrag({
    read: () => structureSnapshotOf(session.getState()),
    apply: (command, from, step) => runStructureCommand(session, command, step, from),
    end: () => {
      dispatch(strokeEnded());
      dispatch(scrollEnded());
    },
    cancelled: (editing) => {
      dispatch(strokeCancelled());
      const { hover } = session.getState().selection;
      dispatch(selectionChanged({ ...editing, hover, scrolled: null }));
    },
    moved: cursor.set,
  });
  return { ...drag, cursor };
}
