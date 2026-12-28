import type { GalaxyModelSync } from '../../@types/GalaxyModelSync';
import type { FieldRebuilt } from '../stages/@types/FieldRebuilt';

export type FieldModelSync = GalaxyModelSync & {
  /** What this pass's stage rows rebuilt. */
  readonly rebuilt: FieldRebuilt;
};
