import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';

/** `LightMapLayer` in lightMapLayer/io.wesl. */
export type LightMapUniformValues = {
  readonly outerRadius: number;
  readonly heightOld: number;
  readonly heightYoung: number;
  readonly mapRadius: number;
  readonly discFlareRadius: number;
  readonly flareFloor: number;
  readonly liftShare: number;
  readonly liftRadius: number;
  readonly liftHeight: number;
  readonly tailShare: number;
  readonly tailHeight: number;
  readonly warpStrength: number;
  readonly warpTwist: number;
  readonly warpStartRadius: number;
  readonly warpSlope: number;
  readonly youngTint: Readonly<Vec3>;
  readonly lineTint: Readonly<Vec3>;
  readonly lineStrength: number;
};
