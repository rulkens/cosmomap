import { samplerSpec } from '../../../../../services/gpu/resources/samplerSpec';

/** The star block repeats across the disc; its third axis is the slope, which ends. */
export const STAR_BLOCK_SAMPLER = samplerSpec('galaxy:starBlockSampler', {
  addressModeU: 'repeat',
  addressModeV: 'repeat',
  addressModeW: 'clamp-to-edge',
  magFilter: 'linear',
  minFilter: 'linear',
});
