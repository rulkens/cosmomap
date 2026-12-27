import type { AssetSlot } from '../../../../packages/shared/src/@types/loading/AssetSlot';
import type { VolumePyramidRequest } from '../../../@types/data/volume/VolumePyramidRequest';
import type { DetailRegionHost } from '../../../@types/loading/volume/detailRegion/DetailRegionHost';
import type { NebulaVolume } from './NebulaVolume';
import type { NebulaId } from './NebulaId';

/** The nebula Layer's runtime: the pyramid's slot (which owns its textures), the detail region
 *  host and the march's jitter mask, filled by `jitterMaskSlot`. */
export type NebulaeRuntime = {
  readonly volume: AssetSlot<NebulaVolume, VolumePyramidRequest>;
  readonly regions: DetailRegionHost<NebulaId>;
  /** The region textures attached now, which `regions` owns. */
  readonly regionTextures: Map<NebulaId, GPUTexture>;
  readonly jitterMask: GPUTexture;
  readonly jitterMaskSlot: AssetSlot<ArrayBuffer, void>;
};
