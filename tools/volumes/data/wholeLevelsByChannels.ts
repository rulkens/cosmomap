import type { VolumeChannels } from '../../../src/@types/data/volume/VolumeChannels';

/** The block-mean levels a volume ships whole, finest first. A nebula's level 1 would be 120 MB in
 *  its smallest format; its bricks take over from level 2. */
export const WHOLE_LEVELS_BY_CHANNELS: Readonly<Record<VolumeChannels, readonly (1 | 2 | 3)[]>> = {
  r: [1, 2, 3],
  rgba: [2, 3],
};
