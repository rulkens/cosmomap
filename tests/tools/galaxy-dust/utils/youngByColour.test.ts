import { describe, expect, it } from 'vitest';

import { youngByColour } from '../../../../tools/galaxy-dust/utils/youngByColour';
import {
  OLD_BLUEST_GR,
  YOUNG_GR,
} from '../../../../src/layers/milkyWay/field/lightGuide/data/unmeasuredColour.constants';
import { decodeGalaxyMap } from '../../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../../src/utils/galaxy/encodeGalaxyMap';
import { greenShareOf } from '../../../../src/utils/galaxy/greenShareOf';

const grid = { kind: 'square', size: 4 } as const;
/** Cells from redder than any old disc to bluer than the young light. */
const COLOURS = Array.from({ length: 16 }, (_, cell) => -0.15 + 0.07 * cell);

describe('youngByColour', () => {
  const gr = COLOURS.reduce((sum, value) => sum + value, 0) / 16;
  const disc = { youngShare: 0.1, gr };
  const maps = {
    old: encodeGalaxyMap(new Float32Array(16).fill(1), grid, 'light'),
    young: encodeGalaxyMap(new Float32Array(16).fill(1), grid, 'light'),
    colour: encodeGalaxyMap(Float32Array.from(COLOURS), grid, 'colour'),
  };
  const split = youngByColour(disc, maps);
  const old = decodeGalaxyMap(split.maps.old, 'light');
  const young = decodeGalaxyMap(split.maps.young, 'light');
  const { youngShare } = split.disc;
  const colour = decodeGalaxyMap(split.maps.colour, 'colour');

  it('keeps the light and colour of every cell', () => {
    for (let cell = 0; cell < 16; cell++) {
      expect((1 - youngShare) * old[cell]! + youngShare * young[cell]!).toBeCloseTo(1, 1);
      expect(disc.gr + colour[cell]!).toBeCloseTo(COLOURS[cell]!, 2);
    }
    expect(youngShare).toBeGreaterThan(disc.youngShare);
  });

  it('leaves no old light bluer than an old disc, and moves none from a red cell', () => {
    for (let cell = 0; cell < 16; cell++) {
      const lit = youngShare * young[cell]!;
      const rest = (1 - youngShare) * old[cell]!;
      const green = greenShareOf(COLOURS[cell]!);
      if (COLOURS[cell]! > OLD_BLUEST_GR) expect(lit).toBeCloseTo(0.1, 1);
      if (rest > 0.02) {
        const oldGreen = ((lit + rest) * green - lit * greenShareOf(YOUNG_GR)) / rest;
        expect(oldGreen).toBeLessThan(greenShareOf(OLD_BLUEST_GR) + 0.01);
      }
    }
  });
});
