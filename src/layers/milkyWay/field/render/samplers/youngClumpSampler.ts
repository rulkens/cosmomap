import { samplerSpec } from '../../../../../services/gpu/resources/samplerSpec';

/** A tile reads past the field's edges, so it wraps; its third axis, height or slope, ends. */
export const YOUNG_CLUMP_SAMPLER = samplerSpec('galaxy:youngClumpSampler', {
  addressModeU: 'repeat',
  addressModeV: 'repeat',
  addressModeW: 'clamp-to-edge',
  magFilter: 'linear',
  minFilter: 'linear',
  mipmapFilter: 'linear',
});
