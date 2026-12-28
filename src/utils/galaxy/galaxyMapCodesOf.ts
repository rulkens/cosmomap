import type { GalaxyMap } from '../../@types/galaxy/GalaxyMap';

/** A map's cells as codes 0..255, a 16-bit map's with fractions; always a copy. */
export function galaxyMapCodesOf({ codes }: GalaxyMap): Float32Array {
  return codes instanceof Uint16Array
    ? Float32Array.from(codes, (code) => code / 257)
    : Float32Array.from(codes);
}
