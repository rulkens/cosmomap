import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';

/** One drawn axis: both tips relative to the eye, Mpc. */
export type PoleAxis = {
  readonly southRelEyeMpc: Vec3;
  readonly northRelEyeMpc: Vec3;
  readonly color: Vec3;
  readonly ringRadii: Vec2; // as `PoleAxisRow`'s
  readonly opacity: number; // hover fade × size fade × fill-the-view fade
};
