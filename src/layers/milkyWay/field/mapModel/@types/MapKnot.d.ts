import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';

/**
 * An HII region, in the disc plane before any warp. `x`, `z` are in outer radii, the sigmas
 * (along and across its azimuth, and vertical) in parsecs.
 */
export type MapKnot = {
  readonly x: number;
  readonly z: number;
  readonly along: number;
  readonly across: number;
  readonly pole: number;
  /** Line light per unit of `GalaxyDisc.lineShare`, 1 = all of the Milky Way's light. */
  readonly flux: number;
  readonly tint: Readonly<Vec3>;
};
