import { textureSpec } from '../../../../../services/gpu/resources/textureSpec';
import { YOUNG_CLUMP_DEPTH, YOUNG_CLUMP_SIDE } from '../../data/youngClump.constants';

/** The young clumping's 3D field. Baked once a device and copied into each Map renderer's. */
export const YOUNG_CLUMP_FIELD_TEXTURE = textureSpec({
  size: [YOUNG_CLUMP_SIDE, YOUNG_CLUMP_SIDE, YOUNG_CLUMP_DEPTH],
  dimension: '3d',
  format: 'r8unorm',
  usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
});
