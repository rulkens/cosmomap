import type { Vec2 } from '../../../packages/shared/src/@types/math/Vec2';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';
import type { OrbitTrailColumns } from '../../services/gpu/renderers/bodies/@types/OrbitTrailColumns';
import type { OrbitConic } from '../../@types/scene/OrbitConic';
import type { OrbitTrailBody } from '../../@types/rendering/orbitTrailRenderer/OrbitTrailBody';
import { RENDER_ORIGIN_MPC } from '../../data/renderOrigin';
import {
  CULL_PX,
  FULL_PX,
  TRAIL_GAP_MAX_PX,
  TRAIL_GAP_RADII,
  TRAIL_GAP_SIZE_PX,
} from '../../data/bodies/orbitTrailConstants';
import { SCALE_UNITS } from '../../data/scaleUnits';
import { projectOrbitArc } from '../camera/bodyCompose/projectOrbitArc';
import { apparentSizePx } from '../math/apparentSizePx';
import { distance3 } from '../math/distance3';
import { fadeBand } from '../math/fadeBand';
import { bodyApparentDiameterPx } from '../scene/bodyApparentDiameterPx';
import { eyeRelativeOrbitBasisKm } from './eyeRelativeOrbitBasisKm';
import { nearestOrbitAnomaly } from './nearestOrbitAnomaly';

/**
 * writes one conic as row `row` of the orbit-trail columns (one per
 * `OrbitInstance` field), or writes nothing and returns false when the orbit is deep sub-pixel or
 * wholly behind the camera.
 * HARD INVARIANT: `slabVp` is `view.slab.vp`, NOT `view.vp` (see `projectOrbitArc`).
 */
export function writeOrbitTrailRecord(
  input: OrbitConic & {
    readonly slabVp: Float64Array;
    readonly viewportPx: Readonly<Vec2>;
    readonly eyeMpc: Readonly<Vec3>;
    readonly pxPerRad: number;
    readonly color: Readonly<Vec3>;
    readonly fade: number;
    readonly body: OrbitTrailBody | null;
  },
  columns: OrbitTrailColumns,
  row: number,
): boolean {
  const { eyeMpc, centerMpc, semiMajorMpc, semiMinorMpc, viewportPx } = input;
  const distanceMpc = Math.hypot(
    centerMpc[0] - eyeMpc[0],
    centerMpc[1] - eyeMpc[1],
    centerMpc[2] - eyeMpc[2],
  );
  const semiMajorLenMpc = Math.hypot(semiMajorMpc[0], semiMajorMpc[1], semiMajorMpc[2]);
  const diameterPx = apparentSizePx({
    diameterKpc: 2 * semiMajorLenMpc * 1000,
    distanceMpc,
    pxPerRad: input.pxPerRad,
  });
  if (diameterPx < CULL_PX) return false;
  const alpha = Math.min(1, (diameterPx - CULL_PX) / (FULL_PX - CULL_PX)) * input.fade;

  const nearAnomaly = nearestOrbitAnomaly(eyeMpc, centerMpc, semiMajorMpc, semiMinorMpc);
  eyeRelativeOrbitBasisKm(
    { eyeMpc, centerMpc, semiMajorMpc, semiMinorMpc, nearAnomaly },
    columns,
    row,
  );
  const { nearKm } = columns;
  const nearKmLen = Math.hypot(nearKm[row * 3]!, nearKm[row * 3 + 1]!, nearKm[row * 3 + 2]!);
  projectOrbitArc(
    input.slabVp,
    centerMpc,
    semiMajorMpc,
    semiMinorMpc,
    RENDER_ORIGIN_MPC,
    nearAnomaly,
    nearKmLen / (semiMajorLenMpc * SCALE_UNITS.MPC_TO_M * SCALE_UNITS.M_TO_KM),
    columns,
    row,
  );
  if (columns.arc[row * 4]! >= columns.arc[row * 4 + 1]!) return false;
  const v4 = row * 4;
  const { params, phase } = columns;
  params[v4] = input.color[0];
  params[v4 + 1] = input.color[1];
  params[v4 + 2] = input.color[2];
  params[v4 + 3] = input.eccentricity;
  phase[v4] = input.meanAnomalyRad;
  phase[v4 + 1] = alpha;
  phase[v4 + 2] = viewportPx[0]; // ribbon vertex stage's divisor
  phase[v4 + 3] = viewportPx[1];
  // All four lanes every time: the columns are reused across frames.
  const { gapPx } = columns;
  gapPx.fill(0, v4, v4 + 4);
  const { body, slabVp: vp, pxPerRad } = input;
  if (body === null) return true;
  const { positionMpc, radiusM } = body;
  const sizePx = bodyApparentDiameterPx({ positionMpc, radiusM, camPosMpc: eyeMpc, pxPerRad });
  const unitMpc = radiusM * SCALE_UNITS.M_TO_MPC * fadeBand(TRAIL_GAP_SIZE_PX, sizePx);
  if (unitMpc === 0) return true;
  // The body's centre as `projectOrbitArc` maps the conic: origin-relative, f64.
  const x = positionMpc[0] - RENDER_ORIGIN_MPC[0];
  const y = positionMpc[1] - RENDER_ORIGIN_MPC[1];
  const z = positionMpc[2] - RENDER_ORIGIN_MPC[2];
  const clipW = vp[3]! * x + vp[7]! * y + vp[11]! * z + vp[15]!;
  const rangeMpc = distance3(positionMpc, eyeMpc);
  // A centre behind the eye has no px position; with the eye inside the gap, all is hidden anyway.
  if (clipW > 0) {
    const clipX = vp[0]! * x + vp[4]! * y + vp[8]! * z + vp[12]!;
    const clipY = vp[1]! * x + vp[5]! * y + vp[9]! * z + vp[13]!;
    gapPx[v4] = (0.5 + (0.5 * clipX) / clipW) * viewportPx[0];
    gapPx[v4 + 1] = (0.5 - (0.5 * clipY) / clipW) * viewportPx[1];
  } else if (TRAIL_GAP_RADII.hidden * unitMpc < rangeMpc) {
    return true;
  }
  const radiusPx = (radii: number) =>
    pxPerRad * Math.tan(Math.asin(Math.min(1, (radii * unitMpc) / rangeMpc)));
  gapPx[v4 + 2] = Math.min(TRAIL_GAP_MAX_PX, radiusPx(TRAIL_GAP_RADII.hidden));
  gapPx[v4 + 3] = Math.min(2 * TRAIL_GAP_MAX_PX, radiusPx(TRAIL_GAP_RADII.whole));
  return true;
}
