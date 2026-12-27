import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import type { MapWork } from '../@types/MapWork';

export function mapWorkOf(asset: FieldModelAsset): MapWork {
  const { mapDust } = asset.model;
  // A fresh object each time: `MapState.assets` keys by it.
  return { asset, request: mapDust && { ...mapDust } };
}
