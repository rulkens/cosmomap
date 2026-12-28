import { put, select, takeEvery } from 'typed-redux-saga';
import { applyStructureCommand } from '../../../../galaxy-editor/edit/applyStructureCommand';
import { pruneEditing } from '../../../../galaxy-editor/edit/pruneEditing';
import { CURATOR_STRUCTURE_RULES } from '../../trace/data/curatorStructureRules.constant';
import { structureSnapshotOf } from '../../trace/utils/structureSnapshotOf';
import { redone, structureApplied, undone } from '../document/documentSlice';
import { selectionChanged } from '../selection/selectionSlice';
import { settingsChanged } from '../view/viewSlice';
import { structureCommanded } from './structureCommanded';

/** Calls the core once and hands both slices what it made. */
function* commandSaga({ payload }: ReturnType<typeof structureCommanded>) {
  const { command, step, from } = payload;
  const now = yield* select(structureSnapshotOf);
  const { drawing, editing } = from ?? now;
  const result = applyStructureCommand(drawing, editing, command, CURATOR_STRUCTURE_RULES);
  const { arms, centre } = result.drawing;
  if (
    arms === now.drawing.arms &&
    centre === now.drawing.centre &&
    result.editing === now.editing
  ) {
    return;
  }
  yield* put(structureApplied({ result, step }));
  // An outline added or stepped to has to be seen.
  if (command.type === 'addOrStepOutline') yield* put(settingsChanged({ ellipses: true }));
}

/** A step through the history can take away what was picked. */
function* pruneSaga() {
  const { drawing, editing } = yield* select(structureSnapshotOf);
  yield* put(selectionChanged(pruneEditing(drawing, editing)));
}

export function* watchStructureSaga() {
  yield* takeEvery(structureCommanded, commandSaga);
  yield* takeEvery([undone, redone], pruneSaga);
}
