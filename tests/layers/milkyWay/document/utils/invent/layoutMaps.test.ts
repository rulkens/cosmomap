/** Risk: a laid-out disc loses light off the edge of its map, or moves it between its parts. */
import { describe, expect, it } from 'vitest';
import { layoutMaps } from '../../../../../../src/layers/milkyWay/document/utils/invent/layoutMaps';
import type { GalaxyDiscLayout } from '../../../../../../src/layers/milkyWay/field/structure/@types/GalaxyDiscLayout';
import { decodeGalaxyMap } from '../../../../../../src/utils/galaxy/decodeGalaxyMap';

const blob = { angle: 0 } as const;
const layout = {
  stars: [
    { ...blob, x: -0.5, z: 0, major: 0.08, minor: 0.08, share: 0.8 },
    // Half of this one lies outside the disc.
    { ...blob, x: 1, z: 0, major: 0.08, minor: 0.08, share: 0.2 },
  ],
  dust: { blobs: [] },
} as unknown as GalaxyDiscLayout;
const grid = { kind: 'polar', columns: 192, rings: 64, rMin: 0.02 } as const;

describe('layoutMaps', () => {
  it('keeps every blob’s share of the light, also one that reaches past the edge', () => {
    const cells = decodeGalaxyMap(layoutMaps(layout, grid).old, 'light');
    let left = 0;
    let right = 0;
    cells.forEach((value, cell) => {
      const radius = grid.rMin ** (1 - (Math.floor(cell / 192) + 0.5) / 64);
      const flux = value * radius ** 2;
      if (Math.cos((((cell % 192) + 0.5) / 192) * 2 * Math.PI) < 0) left += flux;
      else right += flux;
    });
    expect(left / (left + right)).toBeCloseTo(0.8, 2);
  });
});
