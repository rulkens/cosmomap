import type { StructureCommand } from '../../../../../src/@types/galaxy/edit/StructureCommand';
import type { StructureSnapshot } from '../../../../../src/@types/galaxy/edit/StructureSnapshot';
import { applyStructureCommand } from '../../../../../src/utils/galaxy/structure/edit/applyStructureCommand';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { structureApplied } from '../../state/document/documentSlice';
import { settingsChanged } from '../../state/view/viewSlice';
import { CURATOR_STRUCTURE_RULES } from '../data/curatorStructureRules.constant';
import { structureSnapshotOf } from './structureSnapshotOf';

/**
 * Calls the core once and hands both slices what it made. `from` is what a drag took hold of;
 * commands of one `step` are one undo step.
 */
export function runStructureCommand(
  { getState, dispatch }: Pick<TraceSession, 'getState' | 'dispatch'>,
  command: StructureCommand,
  step?: string,
  from?: StructureSnapshot,
): void {
  const now = structureSnapshotOf(getState());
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
  dispatch(structureApplied({ result, step }));
  // An outline added or stepped to has to be seen.
  if (command.type === 'addOrStepOutline') dispatch(settingsChanged({ ellipses: true }));
}
