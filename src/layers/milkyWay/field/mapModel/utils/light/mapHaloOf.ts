import type { GalaxyHalo } from '../../../../@types/galaxy/GalaxyHalo';
import type { GalaxyFieldComponent } from '../../../mixture/@types/GalaxyFieldComponent';
import { HALO_COLOR } from '../../../mixture/data/haloColor.constants';
import { galaxyFieldInverseCovariance } from '../../../mixture/utils/galaxyFieldInverseCovariance';
import { TAU_ROOT3 } from '../../../starFormation/data/tauRoot3';
import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import { MILKY_WAY_LUMINOSITY } from '../../data/milkyWayLuminosity.constants';
import { ROUNDEST_HALO } from '../../data/roundestHalo.constants';

/** The faint flattened envelope as one component of the smooth field; none without light. */
export function mapHaloOf(halo: GalaxyHalo, radiusKpc: number): GalaxyFieldComponent[] {
  if (halo.light <= 0) return [];
  const sigma = halo.radius * unitsOfKpc(radiusKpc);
  const pole = sigma * Math.min(halo.flattening, ROUNDEST_HALO);
  return [
    {
      amplitude: (MILKY_WAY_LUMINOSITY * halo.light) / (TAU_ROOT3 * sigma * sigma * pole),
      // No warp shear: a stellar halo does not bend with the disc.
      ...galaxyFieldInverseCovariance({
        sigmaAlong: sigma,
        sigmaPole: pole,
        sigmaAcross: sigma,
        tiltRad: 0,
        shearX: 0,
        shearZ: 0,
      }),
      boundRadius: Math.max(sigma, pole),
      color: HALO_COLOR,
      center: [0, 0, 0],
    },
  ];
}
