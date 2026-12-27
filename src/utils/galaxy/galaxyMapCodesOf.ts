import type { GalaxyMap } from '../../@types/galaxy/GalaxyMap';

/**
 * A map's cells as codes 0..255, the one reading of `bytes`. A 16-bit map's codes have fractions:
 * its two bytes a cell, low first, over 257.
 */
export function galaxyMapCodesOf(map: GalaxyMap): Float32Array {
  const text = atob(map.bytes);
  if (map.bits !== 16) return Float32Array.from(text, (char) => char.charCodeAt(0));
  return Float32Array.from(
    { length: text.length / 2 },
    (_, cell) => (text.charCodeAt(2 * cell) + 256 * text.charCodeAt(2 * cell + 1)) / 257,
  );
}
