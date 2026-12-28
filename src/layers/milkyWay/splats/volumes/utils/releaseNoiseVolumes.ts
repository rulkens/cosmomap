import { releaseKeyed } from '../../../../../services/gpu/resources/releaseKeyed';
import type { NoiseVolumesRenderer } from '../@types/NoiseVolumesRenderer';

/** Frees the baked volumes and the star grain with its bake scratch; a partly failed bake leaves some keys resident and this frees those too. */
export function releaseNoiseVolumes(volumes: NoiseVolumesRenderer): void {
  releaseKeyed(volumes.resources.volumes);
  releaseKeyed(volumes.resources.starGrain);
  releaseKeyed(volumes.resources.starGrainScratch);
}
