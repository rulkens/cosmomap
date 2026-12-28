/** Risk: the layer's thickness changes how much dust there is. */
import { describe, expect, it } from 'vitest';
import { mapDustLayerOf } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/mapDustLayerOf';
import type { Galaxy } from '../../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';

const galaxy = {
  seed: 3,
  radiusKpc: 17.5,
  maps: { dust: { grid: { kind: 'square', size: 1 }, codes: new Uint8Array(1) }, curves: [] },
  disc: { light: 1, height: 0.02, warp: { height: 0.1, start: 0.6, twist: 0 } },
  bulge: { light: 0.2, radius: 0.05 },
  bar: { light: 0 },
  halo: { light: 0.02 },
  dust: { meanAv: 0.5, height: 0.01, rV: 3.1 },
} as unknown as Galaxy;

describe('mapDustLayerOf', () => {
  const layer = (height: number) =>
    mapDustLayerOf({ ...galaxy.dust, height, warp: galaxy.disc.warp, radiusKpc: 17.5 }, {
      window: { width: 512 },
    } as Parameters<typeof mapDustLayerOf>[1]).values;

  it('spreads the same amount of dust over any thickness', () => {
    expect(layer(0.02).meanColumnTau).toBe(layer(0.01).meanColumnTau);
    expect(layer(0.02).height).toBeCloseTo(2 * layer(0.01).height, 10);
  });
});
