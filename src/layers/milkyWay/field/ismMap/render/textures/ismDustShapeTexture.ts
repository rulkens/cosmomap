import type { TextureSpec } from '../../../../../../@types/rendering/resources/TextureSpec';
import { textureSpec } from '../../../../../../services/gpu/resources/textureSpec';
import {
  ISM_MAP_DUST_SHAPE_LEVELS,
  ISM_MAP_DUST_SHAPE_MIPS,
} from '../../data/ismMapDustShape.constants';

/** A 2D array, one layer per height step: rg16float cannot be written as storage, so the bake fills a buffer and copies it here. */
export function ismDustShapeTexture(side: number): TextureSpec {
  return textureSpec({
    size: [side, side, ISM_MAP_DUST_SHAPE_LEVELS - 1],
    format: 'rg16float',
    mipLevelCount: ISM_MAP_DUST_SHAPE_MIPS,
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
  });
}
