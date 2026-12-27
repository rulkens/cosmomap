import { samplerSpec } from '../../../../../services/gpu/resources/samplerSpec';

/** The camera window wraps in x and z, and not in height. */
export const DUST_WINDOW_SAMPLER = samplerSpec('galaxy:dustWindowSampler', {
  magFilter: 'linear',
  minFilter: 'linear',
  mipmapFilter: 'linear',
  addressModeU: 'repeat',
  addressModeW: 'repeat',
});
