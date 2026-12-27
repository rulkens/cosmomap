import type { GalaxyMapGrid } from './GalaxyMapGrid';

/**
 * `bytes` is base64, row (ring) major, one byte a cell or two with `bits` 16; `galaxyMapCodesOf`
 * reads them and `decodeGalaxyMap` says what a code means.
 */
export type GalaxyMap = {
  readonly grid: GalaxyMapGrid;
  readonly bytes: string;
  readonly bits?: 16;
};
