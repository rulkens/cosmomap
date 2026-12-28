import type { TextureSpec } from '../../../../../../@types/rendering/resources/TextureSpec';
import { textureSpec } from '../../../../../../services/gpu/resources/textureSpec';
import {
  ISM_MAP_DUST_WINDOW_LEVELS,
  ISM_MAP_DUST_WINDOW_MIPS,
} from '../../data/ismMapDustWindow.constants';

/** rgba8unorm for storage writes and filtering both; only r is used. x, height, z. */
export function ismDustWindowTexture(side: number): TextureSpec {
  return textureSpec({
    size: [side, ISM_MAP_DUST_WINDOW_LEVELS, side],
    dimension: '3d',
    format: 'rgba8unorm',
    mipLevelCount: ISM_MAP_DUST_WINDOW_MIPS,
    usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
  });
}
