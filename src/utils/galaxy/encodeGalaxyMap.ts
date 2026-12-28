import type { GalaxyMap } from '../../@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../@types/galaxy/GalaxyMapGrid';
import type { GalaxyMapKind } from '../../@types/galaxy/GalaxyMapKind';
import { galaxyMapOfCodes } from './galaxyMapOfCodes';

/**
 * A map's cells as codes. `light`: `(code / 255)^2` of the brightest cell, so only the shape is
 * kept. `colour`: g-r over -0.2..1.4 mag. `wide` (16 bits) for a picture's light: in 8 a bright
 * nucleus leaves the disc steps that draw as rings.
 */
export function encodeGalaxyMap(
  values: Float32Array,
  grid: GalaxyMapGrid,
  kind: GalaxyMapKind,
  wide = false,
): GalaxyMap {
  let max = 0;
  for (const value of values) if (value > max) max = value;
  const fine = wide ? 257 : 1;
  const codes = Float64Array.from(values, (value) => {
    const unit =
      kind === 'colour' ? (value + 0.2) / 1.6 : max > 0 ? Math.sqrt(Math.max(0, value) / max) : 0;
    return Math.round(255 * fine * Math.min(1, Math.max(0, unit))) / fine;
  });
  return galaxyMapOfCodes(codes, grid);
}
