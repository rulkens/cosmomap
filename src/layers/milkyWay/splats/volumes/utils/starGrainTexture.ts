import type { NoiseVolumesRenderer } from '../@types/NoiseVolumesRenderer';
import { STAR_GRAIN_KEY } from '../data/starGrainVolume.constants';

/** The star-grain volume, or undefined until its bake has materialised it. Never allocates. */
export function starGrainTexture(volumes: NoiseVolumesRenderer): GPUTexture | undefined {
  return volumes.resources.starGrain.cache.get(STAR_GRAIN_KEY)?.texture;
}
