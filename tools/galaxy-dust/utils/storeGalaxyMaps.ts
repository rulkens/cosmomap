import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';

/**
 * `JSON.stringify` replacer for a measurement file, where a map is base64 with 16-bit codes low
 * byte first under `bits` 16: the form `galaxyMap.py` reads and writes.
 */
export function storeGalaxyMaps(_key: string, value: unknown): unknown {
  const { grid, codes } = (value ?? {}) as Partial<GalaxyMap>;
  if (!grid || !ArrayBuffer.isView(codes)) return value;
  // Every host this runs on is little-endian.
  const bytes = Buffer.from(codes.buffer, codes.byteOffset, codes.byteLength).toString('base64');
  return codes instanceof Uint16Array ? { grid, bytes, bits: 16 } : { grid, bytes };
}
