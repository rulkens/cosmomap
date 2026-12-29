import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';
import type { OrbitTrailColumns } from '../../services/gpu/renderers/bodies/@types/OrbitTrailColumns';
import { SCALE_UNITS } from '../../data/scaleUnits';

const MPC_TO_KM = SCALE_UNITS.MPC_TO_M * SCALE_UNITS.M_TO_KM;

/**
 * one orbit's 3D ellipse, rooted at the anomaly nearest the eye, as row `row` of the `nearKm`,
 * `tangentKm` and `radialKm` columns, for the conic fragment's occlusion test, which rebuilds the
 * orbit point behind a pixel as `near + sin d·tangent − (1 − cos d)·radial`.
 *
 * The eye is subtracted in f64 Mpc BEFORE the unit change — the seam
 * `bodyRelativePose` relies on: the shared heliocentric magnitude cancels
 * first, then only the remainder is scaled. Kilometres because eye-relative
 * Mpc magnitudes are denormal in f32 and some GPUs flush them to zero.
 */
export function eyeRelativeOrbitBasisKm(
  input: {
    readonly eyeMpc: Readonly<Vec3>;
    readonly centerMpc: Readonly<Vec3>;
    readonly semiMajorMpc: Readonly<Vec3>;
    readonly semiMinorMpc: Readonly<Vec3>;
    readonly nearAnomaly: number;
  },
  out: Pick<OrbitTrailColumns, 'nearKm' | 'tangentKm' | 'radialKm'>,
  row: number,
): void {
  const { eyeMpc, centerMpc, semiMajorMpc, semiMinorMpc, nearAnomaly } = input;
  const c = Math.cos(nearAnomaly);
  const s = Math.sin(nearAnomaly);
  const { nearKm, tangentKm, radialKm } = out;
  for (let axis = 0; axis < 3; axis++) {
    const major = semiMajorMpc[axis]!;
    const minor = semiMinorMpc[axis]!;
    const radial = c * major + s * minor;
    const at = row * 3 + axis;
    nearKm[at] = (centerMpc[axis]! - eyeMpc[axis]! + radial) * MPC_TO_KM;
    tangentKm[at] = (c * minor - s * major) * MPC_TO_KM;
    radialKm[at] = radial * MPC_TO_KM;
  }
}
