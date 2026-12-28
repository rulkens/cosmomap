import type { GalaxyDiscWarp } from '../../../@types/galaxy/GalaxyDiscWarp';
import type { GalaxyDust } from '../../../@types/galaxy/GalaxyDust';

/** The dust layer's numbers beside its textures. */
export type MapDustNumbers = Pick<GalaxyDust, 'meanAv' | 'height'> & {
  readonly warp: GalaxyDiscWarp;
  readonly radiusKpc: number;
};
