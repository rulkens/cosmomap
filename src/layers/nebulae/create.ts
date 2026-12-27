import type { LayerCoreDeps } from '../../@types/engine/layer/LayerCoreDeps';
import type { NebulaId } from './@types/NebulaId';
import type { NebulaeRuntime } from './@types/NebulaeRuntime';
import { createDetailRegionHost } from '../../services/loading/volume/detailRegion/load/createDetailRegionHost';
import { createJitterMaskSlot } from '../../services/loading/createJitterMaskSlot';
import { BLUE_NOISE_MASK_SIZE, BLUE_NOISE_MASK_SLICES } from '../../data/volume/blueNoiseMask';
import { PILLARS_OF_CREATION_ENTRY } from './sources/pillars-of-creation';
import { NEBULA_SOURCE_ROWS } from './sources/nebulaSourceRows';
import { createNebulaVolumeSlot } from './volume/load/createNebulaVolumeSlot';

/** The pyramid slot, the detail region host and the jitter mask with its slot. No fade is driven
 *  here: the asset row's `gates` does it. */
export async function create(deps: LayerCoreDeps): Promise<NebulaeRuntime> {
  const { device } = deps.ctx;
  const regionTextures = new Map<NebulaId, GPUTexture>();
  const jitterMask = device.createTexture({
    label: 'nebula-jitter-mask',
    size: [BLUE_NOISE_MASK_SIZE, BLUE_NOISE_MASK_SIZE * BLUE_NOISE_MASK_SLICES],
    format: 'r8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  return {
    volume: createNebulaVolumeSlot(device, PILLARS_OF_CREATION_ENTRY.id),
    regions: createDetailRegionHost<NebulaId>({
      device,
      channels: 'rgba',
      requestRender: deps.requestRender,
      rows: NEBULA_SOURCE_ROWS,
      attachOf: (id) => (texture) => {
        if (texture === null) regionTextures.delete(id);
        else regionTextures.set(id, texture);
      },
    }),
    regionTextures,
    jitterMask,
    jitterMaskSlot: createJitterMaskSlot(device, jitterMask, 'nebula-jitter-mask'),
  };
}
