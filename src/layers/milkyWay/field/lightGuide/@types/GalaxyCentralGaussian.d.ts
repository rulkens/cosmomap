import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';

/** One Gaussian of the bulge or bar; `CentralGaussian` in lightMapLayer/central.wesl. */
export type GalaxyCentralGaussian = {
  readonly center: Vec3;
  /** Direction of the long axis in the disc plane. */
  readonly cosAngle: number;
  /** One over sigma: along, polar, across. */
  readonly inverseSigma: Vec3;
  readonly sinAngle: number;
  /** Peak emission per unit length. */
  readonly emission: Vec3;
};
