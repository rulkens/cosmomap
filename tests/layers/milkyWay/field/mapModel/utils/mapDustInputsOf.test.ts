/**
 * Risk: a dust edit that should only move numbers rebuilds the network (half a second a drag
 * step), or the clouds are sized by another radius than the galaxy's.
 */
import { describe, expect, it } from 'vitest';
import { mapDustInputsOf } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/mapDustInputsOf';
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

describe('mapDustInputsOf', () => {
  it('is the same network input after an edit of any part or dust value', () => {
    const before = mapDustInputsOf(galaxy);
    for (const part of ['disc', 'bulge', 'bar', 'halo', 'dust'] as const) {
      for (const key of Object.keys(galaxy[part])) {
        const edited = { ...galaxy, [part]: { ...galaxy[part], [key]: 9 } };
        const after = mapDustInputsOf(edited);
        for (const name of Object.keys(before) as (keyof typeof before)[]) {
          expect(after[name], `${part}.${key}`).toBe(before[name]);
        }
      }
    }
  });
});
