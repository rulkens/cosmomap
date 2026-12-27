import type { DiscMark } from '../../../../../src/@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../../../src/@types/galaxy/edit/DiscProjection';
import type { StructureEnv } from '../../../../../src/@types/galaxy/edit/StructureEnv';
import type { AppState } from '../../../@types/state/AppState';
import { structureRulesOf } from '../../structure/structureRulesOf';
import { structureSnapshotOf } from './structureSnapshotOf';

/** All an action may look at, read when it is asked for. */
export function structureEnvOf(
  state: AppState,
  cursor: DiscMark | null,
  projection: DiscProjection | null,
): StructureEnv | null {
  const snapshot = structureSnapshotOf(state);
  const history = state.document.galaxy;
  if (!snapshot || !history) return null;
  const { galaxy, drawing, editing } = snapshot;
  return {
    drawing,
    editing,
    // A drag in hand counts: undo ends it and takes it back.
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    hidden: state.ui.structureHidden,
    cursor,
    projection,
    rules: structureRulesOf(galaxy),
  };
}
