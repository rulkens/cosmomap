import type { StructureRequest } from '../../../../galaxy-editor/@types/StructureRequest';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { redone, undone } from '../../state/document/documentSlice';
import { hiddenToggled, settingsChanged } from '../../state/view/viewSlice';

/** What the editor asks of its tool. The trace view is not left by the editor. */
export function runStructureRequest(session: TraceSession, request: StructureRequest): void {
  const { getState, dispatch } = session;
  switch (request.type) {
    case 'undo':
    case 'redo':
      // A drag in hand would go on to move whatever the step leaves under the same index.
      session.release();
      dispatch(request.type === 'undo' ? undone() : redone());
      return;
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
