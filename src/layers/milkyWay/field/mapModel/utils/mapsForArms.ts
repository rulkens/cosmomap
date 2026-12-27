import type { GalaxyArmCurve } from '../../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyMaps } from '../../../@types/galaxy/GalaxyMaps';
import { blendMaps } from '../redraw/utils/blendMaps';
import { changedStretches } from '../redraw/utils/changedStretches';

/**
 * `maps`, a galaxy's picture, with `arms` for its curves: the one place hand-edited curves become
 * maps. It is kept where they did not change and redrawn from itself where they did.
 */
export function mapsForArms(
  maps: GalaxyMaps,
  arms: readonly GalaxyArmCurve[],
  youngShare: number,
): GalaxyMaps {
  const stretches = changedStretches(maps.curves, arms);
  // Rings one column wide hold no picture to redraw from.
  const rings = maps.old.grid.kind === 'polar' && maps.old.grid.columns === 1;
  return stretches.length === 0 || rings ? maps : blendMaps(maps, stretches, arms, youngShare);
}
