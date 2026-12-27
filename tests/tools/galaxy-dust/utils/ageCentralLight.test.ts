import { describe, expect, it } from 'vitest';

import { ageCentralLight } from '../../../../tools/galaxy-dust/utils/ageCentralLight';
import { decodeGalaxyMap } from '../../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../../src/utils/galaxy/encodeGalaxyMap';

const grid = { kind: 'polar', columns: 8, rings: 16, rMin: 0.02 } as const;
const flat = (value: number) => new Float32Array(8 * 16).fill(value);

describe('ageCentralLight', () => {
  it('turns the young light of the middle old, and no light moves outwards', () => {
    const galaxy = {
      radiusKpc: 20,
      disc: { youngShare: 0.4, gr: 0.6 },
      maps: {
        old: encodeGalaxyMap(flat(1), grid, 'light'),
        young: encodeGalaxyMap(flat(1), grid, 'light'),
        colour: encodeGalaxyMap(flat(0.6), grid, 'colour'),
      },
    } as unknown as Parameters<typeof ageCentralLight>[0];
    const { disc, maps } = ageCentralLight(galaxy, 2, 4);
    const old = decodeGalaxyMap(maps.old, 'light');
    const young = decodeGalaxyMap(maps.young, 'light');
    const cell = (ring: number) =>
      [(1 - disc.youngShare) * old[ring * 8]!, disc.youngShare * young[ring * 8]!] as const;
    const [middleOld, middleYoung] = cell(0);
    const [rimOld, rimYoung] = cell(15);
    expect(middleYoung).toBeCloseTo(0);
    expect(middleOld).toBeCloseTo(1, 1);
    expect(rimOld + rimYoung).toBeCloseTo(1, 1);
    expect(rimYoung).toBeCloseTo(0.4, 1);
  });
});
