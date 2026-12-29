import type { GalaxyMap } from '../../@types/galaxy/GalaxyMap';
import type { GalaxyMapKind } from '../../@types/galaxy/GalaxyMapKind';
import { galaxyMapAreaMean } from './galaxyMapAreaMean';
import { galaxyMapCodesOf } from './galaxyMapCodesOf';

/** A map's cells with the mean already out: area mean 1 for `light`, 0 for `colour`. */
export function decodeGalaxyMap(map: GalaxyMap, kind: GalaxyMapKind): Float32Array {
  const values = galaxyMapCodesOf(map).map((code) =>
    kind === 'colour' ? -0.2 + (1.6 * code) / 255 : (code / 255) ** 2,
  );
  const mean = galaxyMapAreaMean(values, map.grid);
  if (kind === 'colour') return values.map((value) => value - mean);
  return mean > 0 ? values.map((value) => value / mean) : values;
}
