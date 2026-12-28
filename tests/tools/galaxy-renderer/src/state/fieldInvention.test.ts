/** Risk: Field stops drawing what origin/main draws for the same type and seed. */
import { describe, expect, it, vi } from 'vitest';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../src/data/milkyWay/milkyWayGalaxyParams';
import { fieldParamsOf } from '../../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import { openInventedGalaxy } from '../../../../../tools/galaxy-renderer/src/state/invent/openInventedGalaxy';
import type { Invention } from '../../../../../tools/galaxy-renderer/@types/link/Invention';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/inventGalaxyInWorker', () => ({
  inventGalaxyInWorker: async (hubbleType: string, seed: number) => ({
    ...barredGalaxy,
    hubbleType,
    seed,
  }),
}));
vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/loadGalaxyIrregulars', () => ({
  loadGalaxyIrregulars: async () => [],
}));

async function invent(invention: Invention) {
  const store = createGalaxyStore();
  await openInventedGalaxy(store.dispatch, invention);
  const { galaxy, look } = store.getState().document;
  return {
    galaxy: galaxy!.now,
    params: fieldParamsOf(galaxy!.now, look.recipe, look.sprites.legacy),
  };
}

const MAIN = MILKY_WAY_GALAXY_PARAMS;

// What origin/main's type chips write over the params it boots with.
const PICKED = [
  ['SBb', { bulgeSize: 0.7, armWinding: 0.5, youngStars: 0.6 }, { armStrength: 1.1, hii: 1.1 }],
  ['Sc', { bulgeSize: 0.42, armWinding: 0.78, youngStars: 0.75 }, { armStrength: 1.2, hii: 1.5 }],
  ['S0', {}, { spriteDust: 0.15 }],
  ['E5', {}, { spriteDust: 0 }],
  ['Irr', {}, { hii: 0.1 }],
] as const;

describe('a galaxy invented for Field', () => {
  it.each(PICKED)('is origin/main’s %s', async (type, shared, legacy) => {
    const { params, galaxy } = await invent({
      hubbleType: type,
      seed: 5,
      draw: {},
      model: 'field',
    });
    const expected = { ...MAIN.shared, ...shared, seed: 5 };
    expect(params.type).toBe(type);
    for (const [key, value] of Object.entries(expected)) {
      expect(params.shared[key as keyof typeof expected], key).toEqual(
        typeof value === 'number' ? expect.closeTo(value, 6) : value,
      );
    }
    expect(params.legacy).toMatchObject({ ...MAIN.legacy, ...legacy });
    expect(Object.values(galaxy.sources).map((source) => source.kind)).not.toContain('edited');
  });

  it('randomizes uniformly over origin/main’s ranges, the same way for the same seed', async () => {
    const invention: Invention = {
      hubbleType: 'Sb',
      seed: 9,
      draw: {},
      model: 'field',
      random: true,
    };
    const { params } = await invent(invention);
    expect((await invent(invention)).params).toEqual(params);
    // main's warp twist runs to 6.28 and its bar from 0.4.
    expect(params.shared.barStrength).toBeGreaterThanOrEqual(0.4);
    expect(params.shared.radius).toBeCloseTo(MAIN.shared.radius!);
    expect(params.shared.armCount).not.toBeUndefined();
  });

  it('leaves a Map invention its drawn sizes, with the arm knobs for Field', async () => {
    const { params, galaxy } = await invent({ hubbleType: 'Sc', seed: 5, draw: {}, model: 'map' });
    expect(galaxy.radiusKpc).toBe(barredGalaxy.radiusKpc);
    expect(galaxy.bulge).toEqual(barredGalaxy.bulge);
    expect(params.shared).toMatchObject({ armCount: 4, armWinding: 0.78 });
  });
});
