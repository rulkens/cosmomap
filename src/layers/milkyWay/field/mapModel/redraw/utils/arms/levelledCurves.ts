import type { GalaxyArmCurve } from '../../../../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyMaps } from '../../../../../@types/galaxy/GalaxyMaps';
import { armStrengthsOf } from '../../../../drawnArms/utils/armStrengthsOf';

/**
 * `curves` with their contrasts set to the strength their arm has in the measured light: the trace
 * gives how it varies along the arm, the light how strong it is. A copied or added arm takes `look`'s.
 */
export function levelledCurves(
  maps: GalaxyMaps,
  youngShare: number,
  curves: readonly GalaxyArmCurve[],
): GalaxyArmCurve[] {
  // A generated map's curves are in the painter's units, and the galaxy's usual arm is read off
  // the same ones, so the units cancel. Shifted to the light's, a drawn arm came out at a fifth.
  if (maps.old.grid.kind === 'square') return [...curves];
  const strengths = armStrengthsOf(maps, youngShare);
  return curves.map((curve) => {
    const id = curve.look ?? curve.id;
    const measured = maps.curves.find((c) => c.id === id);
    const strength = strengths.get(id);
    if (!measured || strength === undefined) return curve;
    const level =
      strength - measured.nodes.reduce((sum, n) => sum + n.contrast, 0) / measured.nodes.length;
    return { ...curve, nodes: curve.nodes.map((n) => ({ ...n, contrast: n.contrast + level })) };
  });
}
