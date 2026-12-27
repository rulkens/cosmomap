import { loadDataManifest } from '@cosmomap/shared/src/services/loading/dataManifest';
import { fetchVolumePyramidSidecar } from '../../../../../src/services/loading/volume/fetchVolumePyramidSidecar';
import { loadVolumePyramid } from '../../../../../src/services/loading/volume/loadVolumePyramid';
import type { NebulaVolume } from '../../../../../src/layers/nebulae/@types/NebulaVolume';
import type { NebulaVolumeSidecar } from '../../../../../src/layers/nebulae/@types/NebulaVolumeSidecar';

/** The app's own pyramid, through the app's loader, at its finest streamed level but one. */
export async function loadShippedVolume(
  device: GPUDevice,
  id: string,
  signal: AbortSignal,
): Promise<NebulaVolume> {
  await loadDataManifest();
  const geometry = await fetchVolumePyramidSidecar<NebulaVolumeSidecar>(id, signal);
  const { emission, extinction } = geometry;
  const volume = await loadVolumePyramid(
    device,
    { binBaseName: id, baseLevel: 2, channels: 'rgba', geometry },
    signal,
    () => {},
  );
  return { ...volume, emission, extinction };
}
