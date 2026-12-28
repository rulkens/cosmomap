import type { GalaxyMap } from '../../@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../@types/galaxy/GalaxyMapGrid';

/**
 * A map from codes 0..255 that already mean what a `GalaxyMap`'s do, kept as they are: encoding
 * their values again would round a second time whenever the brightest code is under 255. Whole
 * codes are stored in 8 bits, any fraction among them in 16.
 */
export function galaxyMapOfCodes(codes: ArrayLike<number>, grid: GalaxyMapGrid): GalaxyMap {
  let wide = false;
  for (let i = 0; i < codes.length && !wide; i++) wide = !Number.isInteger(codes[i]!);
  return {
    grid,
    codes: wide
      ? Uint16Array.from(codes, (code) => Math.round(257 * code))
      : Uint8Array.from(codes),
  };
}
