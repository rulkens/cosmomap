import type { MapModelAsset } from '../@types/MapModelAsset';
import type { MapWork } from '../@types/MapWork';

export function mapWorkOf(asset: MapModelAsset): MapWork {
  // A fresh object each time: `MapState.assets` keys by it.
  return { asset, request: { ...asset.model.dust } };
}
