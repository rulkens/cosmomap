import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';

/** A curve's warped point and its orthonormal frame there, model units. */
export type GalaxyCurveFrame = {
  readonly point: Vec3;
  readonly along: Vec3;
  readonly across: Vec3;
  readonly pole: Vec3;
};
