import type { GalaxyDiscWarp } from '../../../../@types/galaxy/GalaxyDiscWarp';
import type { MapKnot } from '../../@types/MapKnot';
import type { GalaxyFieldComponent } from '../../../mixture/@types/GalaxyFieldComponent';
import { inverseCovarianceFromFrame } from '../../../mixture/utils/inverseCovarianceFromFrame';
import { pcToUnits } from '../../../mixture/utils/pcToUnits';
import { warpRise } from '../../../mixture/utils/warpRise';
import { TAU_ROOT3 } from '../../../starFormation/data/tauRoot3';
import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import { MILKY_WAY_LUMINOSITY } from '../../data/milkyWayLuminosity.constants';

const HII_GRAIN = 0.3;

/** The knots as splats, lifted onto the warped disc, at the galaxy's line share. */
export function mapKnotComponents(
  knots: readonly MapKnot[],
  warp: GalaxyDiscWarp,
  lineShare: number,
  radiusKpc: number,
): GalaxyFieldComponent[] {
  const outerRadius = unitsOfKpc(radiusKpc);
  const start = warp.start * outerRadius;
  return knots.map((knot) => {
    const radius = Math.hypot(knot.x, knot.z) * outerRadius;
    const angle = Math.atan2(knot.z, knot.x);
    let height = 0;
    if (warp.height > 0 && radius > start) {
      const rel = (radius - start) / Math.max(1e-4, outerRadius - start);
      height = warp.height * outerRadius * warpRise(rel) * Math.sin(angle - warp.twist * rel);
    }
    const along = pcToUnits(knot.along);
    const across = pcToUnits(knot.across);
    const pole = pcToUnits(knot.pole);
    const flux = MILKY_WAY_LUMINOSITY * knot.flux * lineShare;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      amplitude: flux / (TAU_ROOT3 * along * across * pole),
      ...inverseCovarianceFromFrame(
        { along: [-sin, 0, cos], across: [cos, 0, sin], pole: [0, 1, 0] },
        { along, across, pole },
      ),
      color: knot.tint,
      center: [radius * cos, height, radius * sin],
      boundRadius: Math.max(along, across, pole),
      textureWeight: -HII_GRAIN,
      // hiiSplat/shadeCommon.wesl: negative marks line light, which the colour strength scales.
      starsWeight: -1,
    };
  });
}
