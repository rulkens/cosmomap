import type { AssetSlot } from '../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { DustVolume } from '../@types/DustVolume';
import type { VolumePyramidRequest } from '../../../../@types/data/volume/VolumePyramidRequest';
import { createAssetSlot } from '../../../../../packages/shared/src/services/loading/AssetSlot';
import { loadVolumePyramid } from '../../../../services/loading/volume/loadVolumePyramid';
import { fetchVolumePyramidSidecar } from '../../../../services/loading/volume/fetchVolumePyramidSidecar';
import { EDENHOFER_DUST_ENTRY } from '../../sources/edenhofer-dust';
import { DUST_CODE_CURVE } from '../data/dustCodeCurve.constants';

/**
 * the dust pyramid's asset slot, construction-pure. The slot is the texture's one owner, since two
 * renderers read it: a commit frees the volume it replaces (a tier switch), which the slot itself
 * never does once a commit has run.
 */
export function createDustVolumeSlot(
  device: GPUDevice,
): AssetSlot<DustVolume, VolumePyramidRequest> {
  let held: DustVolume | null = null;
  return createAssetSlot<DustVolume, VolumePyramidRequest>({
    name: EDENHOFER_DUST_ENTRY.id,
    fetch: async (req, signal, onProgress) => {
      const sidecar = await fetchVolumePyramidSidecar(req.binBaseName, signal);
      const { codeCurve, codeTop } = sidecar;
      // Before the load: a retry then refetches the sidecar, not the pyramid.
      if (codeCurve !== DUST_CODE_CURVE) {
        throw new Error(
          `${req.binBaseName}: codes on '${codeCurve}', the march decodes '${DUST_CODE_CURVE}' (re-run npm run build-dust)`,
        );
      }
      const load = { ...req, channels: 'r' as const, geometry: sidecar };
      const volume = await loadVolumePyramid(device, load, signal, onProgress);
      return { ...volume, codeTop };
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
