import { textureSpec } from '../../../../../../services/gpu/resources/textureSpec';
import type { NoiseVolumeName } from '../../@types/NoiseVolumeName';
import { NOISE_VOLUME_BAKES } from '../../data/noiseVolumeBakes.constants';

/** One baked noise volume: a cube of `size` texels, written by its bake kernel as a storage texture and sampled by the field. */
export function noiseVolumeTextureSpec(name: NoiseVolumeName) {
  const { size } = NOISE_VOLUME_BAKES[name];
  return textureSpec({
    size: [size, size, size],
    dimension: '3d',
    format: 'rgba8unorm',
    usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
  });
}
