import type { GalaxyBar } from '../../../@types/galaxy/GalaxyBar';
import type { GalaxyBulge } from '../../../@types/galaxy/GalaxyBulge';

/** All that `mapCentreOf` reads of a `Galaxy`. */
export type MapCentreInputs = {
  readonly bulge: GalaxyBulge;
  readonly bar: GalaxyBar;
  readonly radiusKpc: number;
};
