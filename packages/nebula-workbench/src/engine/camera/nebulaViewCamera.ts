import type { Vec3 } from '@cosmomap/shared/src/@types/math/Vec3';
import type { NebulaView } from '../../../@types/engine/NebulaView';
import type { NebulaViewCamera } from '../../../@types/engine/NebulaViewCamera';

/** The sun view shows the image's height plus this margin. */
const SUN_MARGIN = 1.08;
const ORBIT_FOV_RAD = (30 * Math.PI) / 180;
// Azimuth π/2, elevation 0 looks down the box's z axis, from the Sun's side.
const FRONT_AZ = Math.PI / 2;

/**
 * The camera of one named view. `imageTan` is the tangent of half the image's angular height, as
 * seen from the Sun, which looks straight down the box's z axis.
 */
export function nebulaViewCamera(
  view: NebulaView,
  sunPc: Vec3,
  imageTan: number,
): NebulaViewCamera {
  if (view === 'sun') {
    const [x, y, z] = sunPc;
    return {
      pose: { az: FRONT_AZ, el: 0, dist: z, target: [x, y, 0] },
      fovRad: 2 * Math.atan(SUN_MARGIN * imageTan),
    };
  }
  if (typeof view === 'object') return { pose: view.pose, fovRad: ORBIT_FOV_RAD };
  // Far enough that the image's height fills the orbit views as it fills the sun view.
  const fit = (SUN_MARGIN * sunPc[2] * imageTan) / Math.tan(ORBIT_FOV_RAD / 2);
  const pose = {
    side: { az: 0, el: 0, dist: fit },
    back: { az: -FRONT_AZ, el: 0, dist: fit },
    close: { az: FRONT_AZ + 0.5, el: 0.15, dist: fit * 0.4 },
  }[view];
  return { pose: { ...pose, target: [0, 0, 0] }, fovRad: ORBIT_FOV_RAD };
}
