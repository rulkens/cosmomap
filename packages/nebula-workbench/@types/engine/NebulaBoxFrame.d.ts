import type { Vec3 } from '@cosmomap/shared/src/@types/math/Vec3';

/** A volume's own axes in the world: the camera orbits in these, in pc from the box centre. */
export type NebulaBoxFrame = {
  readonly centreMpc: Vec3;
  /** Unit world directions of the box's x (image right), y (image up) and z (to the Sun). */
  readonly axes: readonly [Vec3, Vec3, Vec3];
  /** The Sun (the world's origin) in box coordinates, pc. */
  readonly sunPc: Vec3;
};
