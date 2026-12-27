import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import type { DustNetColumn } from '../../dustNet/@types/DustNetColumn';
import type { MapDustInputs } from './MapDustInputs';

/**
 * What Map holds beside the shared `FieldState`: its own dust builds, so Field's slot never sees a
 * Map request.
 */
export type MapState = {
  readonly column: AssetSlot<DustNetColumn, MapDustInputs>;
  /** The model each request was made from: what to draw once its column lands. */
  readonly assets: WeakMap<MapDustInputs, FieldModelAsset>;
};
