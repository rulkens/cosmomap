import { textureSpec } from '../../../../../services/gpu/resources/textureSpec';
import { STAR_BLOCK_SLOPES } from '../../data/starBlock.constants';
import { YOUNG_CLUMP_MIPS, YOUNG_CLUMP_SIDE } from '../../data/youngClump.constants';

/** The field's column table and its mips, laid out as the star block's. */
export const YOUNG_CLUMP_COLUMN_TEXTURE = textureSpec({
  size: [YOUNG_CLUMP_SIDE, YOUNG_CLUMP_SIDE, STAR_BLOCK_SLOPES ** 2],
  dimension: '3d',
  format: 'r8unorm',
  mipLevelCount: YOUNG_CLUMP_MIPS,
  usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
});
