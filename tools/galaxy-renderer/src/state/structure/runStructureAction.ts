import type { StructureAction } from '../../../../../src/@types/galaxy/edit/StructureAction';
import type { StructurePicture } from '../../../@types/structure/StructurePicture';
import type { AppStore } from '../createStore';
import { editRedone, editUndone } from '../slices/documentSlice';
import { editingStructureSet, structureHiddenToggled } from '../slices/uiSlice';
import { runStructureCommand } from './runStructureCommand';
import { structureEnvOf } from './structureEnvOf';

/** One action, as its key or its button asks for it. False where it is not to be had. */
export function runStructureAction(
  action: StructureAction,
  store: AppStore,
  picture: StructurePicture,
): boolean {
  // Esc on a drag in hand puts it back and does nothing else.
  if (action.id === 'stepBack' && picture.drag.cancel()) return true;
  const env = structureEnvOf(store.getState(), picture.cursor(), picture.projection());
  if (!env || !action.enabled(env)) return false;
  const out = action.run(env);
  if (!out) return true;
  switch (out.type) {
    case 'undo':
    case 'redo':
      // A drag in hand would go on to move whatever the step leaves.
      picture.drag.release();
      store.dispatch(out.type === 'undo' ? editUndone() : editRedone());
      break;
    case 'hide':
      picture.drag.release();
      store.dispatch(structureHiddenToggled());
      break;
    case 'leave':
      store.dispatch(editingStructureSet(false));
      break;
    case 'faceOn':
      picture.faceOn();
      break;
    default:
      runStructureCommand(store, out);
  }
  return true;
}
