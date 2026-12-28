import { samplerSpec } from '../../../../../services/gpu/resources/samplerSpec';

export const DUST_COLUMN_SAMPLER = samplerSpec('galaxy:dustColumnSampler', {
  magFilter: 'linear',
  minFilter: 'linear',
  mipmapFilter: 'linear',
  maxAnisotropy: 16,
});
