import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';
import type { Vec4 } from '../../../../packages/shared/src/@types/math/Vec4';
import type { ScalarFieldFrameKind } from '../../../../packages/shared/src/@types/data/volume/ScalarFieldFrameKind';
import type { VolumeUnit } from '../../../../packages/shared/src/@types/data/volume/VolumeUnit';

/** Where a volume pyramid's box sits, whatever its voxels mean. */
export type VolumePyramidGeometry = {
  /** Native grid, voxels (x, y, z). Level k's voxel is 2^k native voxels on a side. */
  readonly gridDims: Vec3;
  /** The unit of `voxelSize` and `origin`; `volumePyramidPlacement` is where they become Mpc. */
  readonly unit: VolumeUnit;
  readonly voxelSize: number;
  /** Native voxel (0,0,0)'s low corner in the box's own axes, in `unit`. */
  readonly origin: Vec3;
  readonly frame: ScalarFieldFrameKind;
  /** Unit quaternion (x, y, z, w) from the box's axes to `frame`, about the frame's origin. */
  readonly rotation: Vec4;
  /** The stored box inside the native grid, native voxels. */
  readonly dataBox: { readonly originVox: Vec3; readonly dims: Vec3 };
};
