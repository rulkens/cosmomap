import type { StructureEnv } from '../../../../../src/@types/galaxy/edit/StructureEnv';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { CURATOR_STRUCTURE_RULES } from '../data/curatorStructureRules.constant';
import { structureSnapshotOf } from './structureSnapshotOf';

/** All an action may look at, read when it is asked for. */
export function structureEnvOf(session: TraceSession): StructureEnv {
  const state = session.getState();
  const { history } = state.document;
  return {
    ...structureSnapshotOf(state),
    // A drag in hand counts: undo ends it and takes it back.
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    hidden: state.view.hidden,
    cursor: session.cursor(),
    projection: session.projection(),
    rules: CURATOR_STRUCTURE_RULES,
  };
}
