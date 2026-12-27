import type { LayerCoreDeps } from '../../@types/engine/layer/LayerCoreDeps';
import type { NebulaId } from './@types/NebulaId';
import type { NebulaeRuntime } from './@types/NebulaeRuntime';
import { createDetailRegionHost } from '../../services/loading/volume/detailRegion/load/createDetailRegionHost';
import { createJitterMaskSlot } from '../../services/loading/createJitterMaskSlot';
import { HDR_TARGET_FORMAT } from '../../data/renderTargetFormats';
import { createOverUpsampleRenderer } from '../../services/gpu/renderers/upsample/render/overUpsampleRenderer';
import { createNebulaRenderer } from './march/render/nebulaRenderer';
import { PILLARS_OF_CREATION_ENTRY } from './sources/pillars-of-creation';
import { NEBULA_SOURCE_ROWS } from './sources/nebulaSourceRows';
import { createNebulaVolumeSlot } from './volume/load/createNebulaVolumeSlot';

/** The pyramid slot, the march and composite renderers, the detail region host and the slot that
 *  fills the march's jitter mask. No fade is driven here: the asset row's `gates` does it. */
export async function create(deps: LayerCoreDeps): Promise<NebulaeRuntime> {
  const { device } = deps.ctx;
  const regionTextures = new Map<NebulaId, GPUTexture>();
  const options = { targetFormat: HDR_TARGET_FORMAT };
  const renderer = createNebulaRenderer(device, options);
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
    renderer,
    upsample: createOverUpsampleRenderer(device, options),
    jitterMaskSlot: createJitterMaskSlot(
      device,
      renderer.resources.jitterMask,
      'nebula-jitter-mask',
    ),
  };
}
