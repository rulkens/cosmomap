import type { AssetSlot } from '../../../../packages/shared/src/@types/loading/AssetSlot';
import type { VolumePyramidRequest } from '../../../@types/data/volume/VolumePyramidRequest';
import type { DetailRegionHost } from '../../../@types/loading/volume/detailRegion/DetailRegionHost';
import type { NebulaVolume } from './NebulaVolume';
import type { NebulaId } from './NebulaId';
import type { NebulaRenderer } from '../march/@types/NebulaRenderer';
import type { UpsampleRenderer } from '../../../@types/rendering/UpsampleRenderer';

/** The nebula Layer's runtime: the pyramid's slot (which owns its textures), the detail region
 *  host, the march and its composite. */
export type NebulaeRuntime = {
  readonly volume: AssetSlot<NebulaVolume, VolumePyramidRequest>;
  readonly regions: DetailRegionHost<NebulaId>;
  /** The region textures attached now, which `regions` owns. */
  readonly regionTextures: Map<NebulaId, GPUTexture>;
  /** It owns the jitter mask, which `jitterMaskSlot` fills. */
  readonly renderer: NebulaRenderer;
  readonly upsample: UpsampleRenderer;
  readonly jitterMaskSlot: AssetSlot<ArrayBuffer, void>;
};
