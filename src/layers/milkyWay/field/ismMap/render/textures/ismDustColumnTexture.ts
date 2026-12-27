import type { TextureSpec } from '../../../../../../@types/rendering/resources/TextureSpec';
import { textureSpec } from '../../../../../../services/gpu/resources/textureSpec';
import {
  ISM_MAP_DUST_COLUMN_MIPS,
  ISM_MAP_DUST_COLUMN_SIZE,
} from '../../data/ismMapDustColumn.constants';

/** rgba16float: the one format both storage-writable and filterable. */
export function ismDustColumnTexture(): TextureSpec {
  return textureSpec({
    size: [ISM_MAP_DUST_COLUMN_SIZE, ISM_MAP_DUST_COLUMN_SIZE],
    format: 'rgba16float',
    mipLevelCount: ISM_MAP_DUST_COLUMN_MIPS,
    usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
  });
}
