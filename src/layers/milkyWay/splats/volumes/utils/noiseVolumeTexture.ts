import type { NoiseVolumesRenderer } from '../@types/NoiseVolumesRenderer';
import type { NoiseVolumeName } from '../@types/NoiseVolumeName';

/** The volume's texture, or undefined until its bake has materialised it. Never allocates. */
export function noiseVolumeTexture(
  volumes: NoiseVolumesRenderer,
  name: NoiseVolumeName,
): GPUTexture | undefined {
  return volumes.resources.volumes.cache.get(name)?.texture;
}
