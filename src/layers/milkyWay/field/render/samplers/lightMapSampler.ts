import { samplerSpec } from '../../../../../services/gpu/resources/samplerSpec';

export const LIGHT_MAP_SAMPLER = samplerSpec('galaxy:lightMapSampler', {
  magFilter: 'linear',
  minFilter: 'linear',
  mipmapFilter: 'linear',
  maxAnisotropy: 4,
});
