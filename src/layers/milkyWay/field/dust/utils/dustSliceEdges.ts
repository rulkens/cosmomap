/**
 * dustSliceEdges — the dust map's per-frame depth-slice partition, read by
 * `deriveFieldFrameLanes`.
 *
 * Full derivation lives in `io.wesl`'s `dustSlices` doc; short version: the
 * spacing between tNear and tFar is GEOMETRIC (equal ratios per slice), which
 * degenerates to linear across [tNear,tFar] from outside the galaxy and turns
 * logarithmic once the eye is inside it and the 0.02*R floor engages (it
 * keeps tNear off zero, since a zero tNear makes tFar/tNear diverge).
 */
import type { FieldDustSlices } from '../@types/FieldDustSlices';
import { smoothstep } from '../../../../../utils/math/smoothstep';

// Eye heights over the disc, in reaches: below, the eye is in the dust and depth order
// needs the geometric slices; above, each ray is split at its own mid-plane crossing.
const PLANE_FROM = 0.05;
const PLANE_FULL = 0.25;

/**
 * @param eyeDistance  Distance from the eye to the dust's own origin (D).
 * @param reachR       The drawn dust's reach (R): its widest splat, or the layer's grid edge.
 * @param eyeHeight    The eye over the disc plane; 0 where the dust is splats.
 */
export function dustSliceEdges(
  eyeDistance: number,
  reachR: number,
  eyeHeight = 0,
): FieldDustSlices {
  const tNear = Math.max(eyeDistance - reachR, 0.02 * reachR);
  const tFar = eyeDistance + reachR;
  const ratio = tFar / tNear;
  return {
    t1: tNear * ratio ** 0.25,
    t2: tNear * ratio ** 0.5,
    t3: tNear * ratio ** 0.75,
    planeShare: smoothstep(PLANE_FROM, PLANE_FULL, Math.abs(eyeHeight) / reachR),
  };
}
