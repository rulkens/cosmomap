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
  let text = '';
  for (let i = 0; i < codes.length; i++) {
    if (wide) {
      const word = Math.round(257 * codes[i]!);
      text += String.fromCharCode(word & 255, word >> 8);
    } else text += String.fromCharCode(codes[i]!);
  }
  return wide ? { grid, bytes: btoa(text), bits: 16 } : { grid, bytes: btoa(text) };
}
