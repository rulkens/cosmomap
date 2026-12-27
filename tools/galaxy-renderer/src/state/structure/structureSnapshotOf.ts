import { pruneEditing } from '../../../../../src/utils/galaxy/structure/edit/pruneEditing';
import type { AppState } from '../../../@types/state/AppState';
import type { GalaxySnapshot } from '../../../@types/structure/GalaxySnapshot';
import { drawingOfGalaxy } from '../../structure/drawingOfGalaxy';

/** What a command starts from; null with no galaxy open. */
export function structureSnapshotOf({ document, structure }: AppState): GalaxySnapshot | null {
  const galaxy = document.galaxy?.now;
  if (!galaxy) return null;
  const drawing = drawingOfGalaxy(galaxy);
  return { galaxy, drawing, editing: pruneEditing(drawing, structure.editing) };
}
