import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';

/**
 * One frame's resolved view. `dist` is the DAMPED distance, which is what the near/far planes
 * must track: the live one would snap the frustum a frame ahead of the image and clip mid-zoom.
 */
export type OrbitCameraView = {
  readonly eye: Vec3;
  readonly target: Vec3;
  readonly fov: number;
  readonly dist: number;
};
