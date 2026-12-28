/** Risk: a maps file reads back other codes than were packed. */
import { describe, expect, it } from 'vitest';
import type { GalaxyMap } from '../../../../../src/@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../../../src/@types/galaxy/GalaxyMapGrid';
import { packGalaxyMaps } from '../../../../../tools/galaxy-document/utils/maps/packGalaxyMaps';
import { unpackGalaxyMaps } from '../../../../../src/layers/milkyWay/document/utils/maps/unpackGalaxyMaps';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const grid: GalaxyMapGrid = { kind: 'polar', columns: 7, rings: 5, rMin: 0.02 };
// Both ends and jumps between them, so that every difference wraps.
const narrow: GalaxyMap = { grid, codes: Uint8Array.from({ length: 35 }, (_, i) => i * 101) };
const wide: GalaxyMap = {
  grid,
  codes: Uint16Array.from({ length: 35 }, (_, i) => [0, 65535, 1, 65528][i % 4]! ^ (i * 977)),
};
const maps = { dust: narrow, old: wide, young: wide, lineLight: narrow, colour: narrow };

describe('packGalaxyMaps', () => {
  it.each([10, 12])('round-trips every map at its stored precision, %i bits', async (wideBits) => {
    const file = { name: 'x.maps.bin', wideBits };
    const packed = await packGalaxyMaps({ ...barredGalaxy.maps, ...maps, file });
    const entry = (map: GalaxyMap) => ({ grid, bits: map === wide ? wideBits : 8 });
    const read = await unpackGalaxyMaps(packed, {
      dust: entry(narrow),
      old: entry(wide),
      young: entry(wide),
      lineLight: entry(narrow),
      colour: entry(narrow),
    });
    expect(read.dust).toEqual(narrow);
    expect(read.colour).toEqual(narrow);
    const half = 2 ** (15 - wideBits);
    read.old.codes.forEach((code, i) => {
      expect(Math.abs(code - wide.codes[i]!)).toBeLessThanOrEqual(half);
    });
  });
});
