import type { Mat4 } from 'wgpu-matrix';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';
import type { CubePlacement } from './CubePlacement';

/** A volume's texture placed in the world, with nothing said about what its codes mean. Its slot
 *  owns the texture. */
export type PlacedVolume = {
  /** 3D; its mip 0 is the base level. */
  readonly texture: GPUTexture;
  readonly placement: CubePlacement;
  /** The unit cube to world space (`buildCubeModelMatrix(placement)`) and its inverse, made once at load. */
  readonly modelMatrix: Mat4;
  readonly invModelMatrix: Mat4;
  /** The stored box in the native grid's [0,1]³: originVox / gridDims and dims / gridDims. */
  readonly nativeBox: { readonly offset: Vec3; readonly scale: Vec3 };
};
