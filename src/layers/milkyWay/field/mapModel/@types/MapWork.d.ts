import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import type { MapDustInputs } from './MapDustInputs';

/** A model and the dust column it needs: drawn together or not at all. Null = no dust asked for. */
export type MapWork = {
  readonly asset: FieldModelAsset;
  readonly request: MapDustInputs | null;
};
