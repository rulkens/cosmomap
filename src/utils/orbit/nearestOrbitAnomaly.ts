import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';

const NEWTON_STEPS = 8;
const MAX_STEP_RAD = 0.5;

/**
 * The eccentric anomaly of the orbit point `centre + cos E·A + sin E·B` nearest the eye, radians.
 * Exact for an eye near the line; from far off or the centre it is only some finite angle.
 */
export function nearestOrbitAnomaly(
  eyeMpc: Readonly<Vec3>,
  centerMpc: Readonly<Vec3>,
  semiMajorMpc: Readonly<Vec3>,
  semiMinorMpc: Readonly<Vec3>,
): number {
  const x = centerMpc[0] - eyeMpc[0];
  const y = centerMpc[1] - eyeMpc[1];
  const z = centerMpc[2] - eyeMpc[2];
  const [ax, ay, az] = semiMajorMpc;
  const [bx, by, bz] = semiMinorMpc;
  // The eye's own anomaly in the orbit's plane: already the answer for an eye on the line.
  let anomaly = Math.atan2(
    -(x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz),
    -(x * ax + y * ay + z * az) / (ax * ax + ay * ay + az * az),
  );
  for (let i = 0; i < NEWTON_STEPS; i++) {
    const c = Math.cos(anomaly);
    const s = Math.sin(anomaly);
    const rx = c * ax + s * bx;
    const ry = c * ay + s * by;
    const rz = c * az + s * bz;
    const tx = c * bx - s * ax;
    const ty = c * by - s * ay;
    const tz = c * bz - s * az;
    const slope = (x + rx) * tx + (y + ry) * ty + (z + rz) * tz;
    const speed = tx * tx + ty * ty + tz * tz;
    const curvature = speed - ((x + rx) * rx + (y + ry) * ry + (z + rz) * rz);
    // Where the distance curves downwards a full Newton step would climb to a maximum.
    const step = slope / (curvature > 0 ? curvature : speed);
    anomaly -= Math.min(MAX_STEP_RAD, Math.max(-MAX_STEP_RAD, step));
  }
  return anomaly;
}
