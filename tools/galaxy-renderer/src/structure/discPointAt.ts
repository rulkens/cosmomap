import type { GalaxyDescription } from '../../../../src/@types/galaxy/GalaxyDescription';
import type { DiscPoint } from '../../@types/structure/DiscPoint';
import { projectDiscPoint } from './projectDiscPoint';

const STEPS = 30;
/** The longest Newton step, outer radii: a warp must not throw the search across the disc. */
const REACH = 0.1;
const NUDGE = 1e-4;
/** sin 5°: flatter than this to the eye, a pixel covers too much disc to edit. */
const FLATTEST = 0.087;

/**
 * The point of the warped disc under a screen position, searched from `near`, so that where the
 * disc folds over itself the point by `near` wins. Null near edge-on.
 */
export function discPointAt(
  [sx, sy]: readonly [number, number],
  geometry: GalaxyDescription,
  viewProj: Float32Array,
  width: number,
  height: number,
  near: DiscPoint,
): DiscPoint | null {
  const project = (x: number, z: number) =>
    projectDiscPoint([x, z], geometry, viewProj, width, height);
  let [x, z] = near;
  for (let step = 0; step < STEPS; step++) {
    const at = project(x, z);
    const east = project(x + NUDGE, z);
    const south = project(x, z + NUDGE);
    if (!at || !east || !south) return null;
    const a = (east[0] - at[0]) / NUDGE;
    const b = (south[0] - at[0]) / NUDGE;
    const c = (east[1] - at[1]) / NUDGE;
    const d = (south[1] - at[1]) / NUDGE;
    const det = a * d - b * c;
    // The two singular values of the screen's Jacobian; their ratio is the disc's foreshortening.
    const sum = a * a + b * b + c * c + d * d;
    const spread = Math.sqrt(Math.max(0, sum * sum - 4 * det * det));
    if (sum - spread <= FLATTEST ** 2 * (sum + spread)) return null;
    const [ex, ey] = [sx - at[0], sy - at[1]];
    if (Math.hypot(ex, ey) < 1e-3) return [x, z];
    const dx = (d * ex - b * ey) / det;
    const dz = (a * ey - c * ex) / det;
    const scale = Math.min(1, REACH / Math.hypot(dx, dz));
    x += dx * scale;
    z += dz * scale;
  }
  return null;
}
