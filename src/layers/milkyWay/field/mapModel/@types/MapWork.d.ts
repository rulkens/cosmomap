import type { MapDustInputs } from './MapDustInputs';
import type { MapModelAsset } from './MapModelAsset';

/** A model and the dust column it needs: drawn together or not at all. */
export type MapWork = {
  readonly asset: MapModelAsset;
  readonly request: MapDustInputs;
};
