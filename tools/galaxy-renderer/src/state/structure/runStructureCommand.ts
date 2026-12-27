import type { StructureCommand } from '../../../../../src/@types/galaxy/edit/StructureCommand';
import type { StructureResult } from '../../../../../src/@types/galaxy/edit/StructureResult';
import { applyStructureCommand } from '../../../../../src/utils/galaxy/structure/edit/applyStructureCommand';
import { galaxyAfter } from '../../structure/galaxyAfter';
import { structureRulesOf } from '../../structure/structureRulesOf';
import type { GalaxySnapshot } from '../../../@types/structure/GalaxySnapshot';
import type { AppStore } from '../createStore';
import { galaxyEdited } from '../slices/documentSlice';
import { editingChanged } from '../slices/structureSlice';
import { structureSnapshotOf } from './structureSnapshotOf';

let commands = 0;

/**
 * Calls the core once and hands both slices what it made. `from` is what a drag took hold of;
 * commands of one `step` are one undo step, and one with no step is its own.
 */
export function runStructureCommand(
  store: Pick<AppStore, 'getState' | 'dispatch'>,
  command: StructureCommand,
  step?: string,
  from?: GalaxySnapshot,
): StructureResult | null {
  const now = structureSnapshotOf(store.getState());
  if (!now) return null;
  const { galaxy, drawing, editing } = from ?? now;
  const result = applyStructureCommand(drawing, editing, command, structureRulesOf(galaxy));
  if (result.editing !== now.editing) store.dispatch(editingChanged(result.editing));
  // Always over the galaxy the command read: a drag's every step starts from the same one.
  const next = galaxyAfter(galaxy, result.drawing, result.recut);
  if (next !== now.galaxy) {
    store.dispatch(galaxyEdited({ galaxy: next, step: step ?? `structure-${++commands}` }));
  }
  return result;
}
