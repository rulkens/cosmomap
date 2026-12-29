import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import type { BodyState } from '../../../../@types/scene/BodyState';
import { FILL_SPAN_RAD } from '../../../../data/labels/fillSpanRad';
import { SCALE_UNITS } from '../../../../data/scaleUnits';
import { fadeBand } from '../../../../utils/math/fadeBand';
import { bodyApparentDiameterPx } from '../../../../utils/scene/bodyApparentDiameterPx';
import { overflowFade } from '../../../../utils/scene/overflowFade';
import { POLE_AXIS_REACH_RADII } from '../data/poleAxisReachRadii.constants';
import { POLE_AXIS_ROWS } from '../data/poleAxisRows.constants';
import { POLE_AXIS_SIZE_FADE_PX } from '../data/poleAxisSizeFadePx.constants';
import type { PoleAxis } from '../@types/PoleAxis';
import type { PoleAxisFades } from '../@types/PoleAxisFades';

/** The axes to draw from `eyeMpc`: faded in, of a body neither too small nor filling the view. */
export function poleAxesOf(input: {
  readonly states: ReadonlyMap<string, BodyState>;
  readonly eyeMpc: Readonly<Vec3>;
  readonly pxPerRad: number;
  readonly viewportPx: Readonly<Vec2>;
  readonly fades: PoleAxisFades;
}): readonly PoleAxis[] {
  const { states, eyeMpc, pxPerRad, viewportPx, fades } = input;
  // The dome's short side is 180°, which no body fills (as `subjectSizeFade`).
  const fillSidePx = Math.min(...viewportPx, pxPerRad * FILL_SPAN_RAD);
  const axes: PoleAxis[] = [];
  for (const { id, radiusM, color, ringRadii } of POLE_AXIS_ROWS) {
    const fade = fades.get(id)?.blend;
    if (!fade) continue;
    const { positionMpc, orientation } = states.get(id)!;
    const diameterPx = bodyApparentDiameterPx({
      positionMpc,
      radiusM,
      camPosMpc: eyeMpc,
      pxPerRad,
    });
    const opacity =
      fade * fadeBand(POLE_AXIS_SIZE_FADE_PX, diameterPx) * overflowFade(diameterPx, fillSidePx);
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
