import type { StructureRequest } from '../../../../../src/@types/galaxy/edit/StructureRequest';
import { pruneEditing } from '../../../../../src/utils/galaxy/structure/edit/pruneEditing';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { redone, undone } from '../../state/document/documentSlice';
import { selectionChanged } from '../../state/selection/selectionSlice';
import { hiddenToggled, settingsChanged } from '../../state/view/viewSlice';
import { structureSnapshotOf } from './structureSnapshotOf';

/** What the editor asks of its tool. The trace view is not left by the editor. */
export function runStructureRequest(session: TraceSession, request: StructureRequest): void {
  const { getState, dispatch } = session;
  switch (request.type) {
    case 'undo':
    case 'redo': {
      // A drag in hand would go on to move whatever the step leaves under the same index.
      session.release();
      dispatch(request.type === 'undo' ? undone() : redone());
      const { drawing, editing } = structureSnapshotOf(getState());
      dispatch(selectionChanged(pruneEditing(drawing, editing)));
      return;
    }
    case 'hide':
      // A drag in hand ends before its handle goes.
      session.release();
      dispatch(hiddenToggled());
      return;
    case 'faceOn':
      dispatch(settingsChanged({ faceOn: !getState().view.settings.faceOn }));
      return;
    case 'leave':
      return;
  }
}
