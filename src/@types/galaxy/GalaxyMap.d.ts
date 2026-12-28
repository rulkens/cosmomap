import type { GalaxyMapGrid } from './GalaxyMapGrid';

/**
 * `codes` are row (ring) major, one a cell. A `Uint16Array` holds them 257 to one 8-bit step;
 * `galaxyMapCodesOf` reads either and `decodeGalaxyMap` says what a code means. A galaxy document
 * does not hold them: they are in the maps file beside it (`packGalaxyMaps`).
 */
export type GalaxyMap = {
  readonly grid: GalaxyMapGrid;
  readonly codes: Uint8Array | Uint16Array;
};
