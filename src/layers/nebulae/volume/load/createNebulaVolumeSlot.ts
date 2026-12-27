import type { AssetSlot } from '../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { NebulaVolume } from '../../@types/NebulaVolume';
import type { VolumePyramidRequest } from '../../../../@types/data/volume/VolumePyramidRequest';
import type { NebulaVolumeSidecar } from '../../@types/NebulaVolumeSidecar';
import type { NebulaId } from '../../@types/NebulaId';
import { createAssetSlot } from '../../../../../packages/shared/src/services/loading/AssetSlot';
import { loadVolumePyramid } from '../../../../services/loading/volume/loadVolumePyramid';
import { fetchVolumePyramidSidecar } from '../../../../services/loading/volume/fetchVolumePyramidSidecar';
import { VOLUME_PYRAMID_DATA_PREFIX } from '../../../../data/volume/volumePyramidDataPrefix';

/**
 * A nebula pyramid's asset slot, construction-pure. The slot is the texture's one owner: a commit
 * frees the volume it replaces (a tier switch), which the slot itself never does.
 */
export function createNebulaVolumeSlot(
  device: GPUDevice,
  id: NebulaId,
): AssetSlot<NebulaVolume, VolumePyramidRequest> {
  let held: NebulaVolume | null = null;
  return createAssetSlot<NebulaVolume, VolumePyramidRequest>({
    name: id,
    fetch: async (req, signal, onProgress) => {
      const sidecar = await fetchVolumePyramidSidecar<NebulaVolumeSidecar>(req.binBaseName, signal);
      const { emission, extinction } = sidecar;
      // Before the load: a retry then refetches the sidecar, not the pyramid.
      if (emission.curve !== 'cbrt' || extinction.curve !== 'cbrt') {
        throw new Error(
          `${VOLUME_PYRAMID_DATA_PREFIX}/${req.binBaseName}.json: codes on '${emission.curve}' and '${extinction.curve}', the march decodes 'cbrt' (re-run npm run build-nebula)`,
        );
      }
      const load = { ...req, channels: 'rgba' as const, geometry: sidecar };
      const volume = await loadVolumePyramid(device, load, signal, onProgress);
      return { ...volume, emission, extinction };
    },
    commit: async (volume) => {
      held?.texture.destroy();
      held = volume;
    },
    onRelease: (volume) => {
      volume.texture.destroy();
      held = null;
    },
    dispose: (volume) => volume.texture.destroy(),
  });
}
