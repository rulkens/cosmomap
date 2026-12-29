import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import type { BodyState } from '../../../../@types/scene/BodyState';
import { SCALE_UNITS } from '../../../../data/scaleUnits';
import { fadeBand } from '../../../../utils/math/fadeBand';
import { bodyApparentDiameterPx } from '../../../../utils/scene/bodyApparentDiameterPx';
import { POLE_AXIS_REACH_RADII } from '../data/poleAxisReachRadii.constants';
import { POLE_AXIS_ROWS } from '../data/poleAxisRows.constants';
import { POLE_AXIS_SIZE_FADE_PX } from '../data/poleAxisSizeFadePx.constants';
import type { PoleAxis } from '../@types/PoleAxis';
import type { PoleAxisFades } from '../@types/PoleAxisFades';

/** The axes that are faded in and big enough to show from `eyeMpc`, ready to draw. */
export function poleAxesOf(input: {
  readonly states: ReadonlyMap<string, BodyState>;
  readonly eyeMpc: Readonly<Vec3>;
  readonly pxPerRad: number;
  readonly fades: PoleAxisFades;
}): readonly PoleAxis[] {
  const { states, eyeMpc, pxPerRad, fades } = input;
  const axes: PoleAxis[] = [];
  for (const { id, radiusM, color, ringRadii } of POLE_AXIS_ROWS) {
    const fade = fades.get(id);
    if (!fade) continue;
    const { positionMpc, orientation } = states.get(id)!;
    const diameterPx = bodyApparentDiameterPx({
      positionMpc,
      radiusM,
      camPosMpc: eyeMpc,
      pxPerRad,
    });
    const opacity = fade * fadeBand(POLE_AXIS_SIZE_FADE_PX, diameterPx);
    if (opacity === 0) continue;
    const reachMpc = POLE_AXIS_REACH_RADII * radiusM * SCALE_UNITS.M_TO_MPC;
    const southRelEyeMpc: Vec3 = [0, 0, 0];
    const northRelEyeMpc: Vec3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      // Eye subtracted here, in f64: the GPU gets the small difference.
      const centre = positionMpc[k]! - eyeMpc[k]!;
      // Orientation is column-major; column 3 is the body's +Z, its north pole.
      const reach = orientation[6 + k]! * reachMpc;
      southRelEyeMpc[k] = centre - reach;
      northRelEyeMpc[k] = centre + reach;
    }
    axes.push({ southRelEyeMpc, northRelEyeMpc, color, opacity, ringRadii });
  }
  return axes;
}
