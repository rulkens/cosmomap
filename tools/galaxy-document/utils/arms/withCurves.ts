import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import { generatesMaps } from '../../../../src/layers/milkyWay/field/mapModel/utils/generatesMaps';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { editGalaxy } from '../editGalaxy';

/**
 * `galaxy` after a change of all its arms at once. Where its picture is generated such a change is
 * one of the recipe, so it goes to the maps' curves too, and hand edits are redrawn over the new
 * picture. A measured picture stays as it is.
 */
export function withCurves(
  galaxy: Galaxy,
  change: (curves: readonly GalaxyArmCurve[]) => readonly GalaxyArmCurve[],
): Galaxy {
  const edited = editGalaxy(galaxy, 'arms', change(galaxy.arms));
  if (!generatesMaps(galaxy)) return edited;
  return { ...edited, maps: { ...edited.maps, curves: change(galaxy.maps.curves) } };
}
