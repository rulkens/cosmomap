import type { NoiseVolumesRenderer } from '../@types/NoiseVolumesRenderer';
import { NOISE_VOLUME_NAMES } from '../data/noiseVolumeNames.constants';
import { noiseVolumeTexture } from './noiseVolumeTexture';
import { starGrainTexture } from './starGrainTexture';

/** True once every volume is resident: the bake's whole outcome, read off the GPU objects, never a flag. */
export function noiseVolumesBaked(volumes: NoiseVolumesRenderer): boolean {
  return (
    NOISE_VOLUME_NAMES.every((name) => noiseVolumeTexture(volumes, name) !== undefined) &&
    starGrainTexture(volumes) !== undefined
  );
}
