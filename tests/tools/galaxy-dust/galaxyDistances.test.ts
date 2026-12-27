import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { GalaxyDustSeedEntry } from '../../../tools/galaxy-dust/@types/GalaxyDustSeedEntry';
import type { GalaxyMagnitudeSeedEntry } from '../../../tools/galaxy-dust/@types/GalaxyMagnitudeSeedEntry';

const read = <T>(seed: string): T[] =>
  JSON.parse(readFileSync(`data/seeds/${seed}.seed.json`, 'utf8')) as T[];

/** A radius from one distance and light from another is a wrong surface brightness. */
describe("a galaxy's one distance", () => {
  const magnitudes = read<GalaxyMagnitudeSeedEntry>('galaxy_magnitudes');

  it('is the one the dust seeds built its extent with', () => {
    const seeded = [
      ...read<GalaxyDustSeedEntry>('galaxy_dust'),
      ...read<GalaxyDustSeedEntry>('galaxy_wide_dust'),
    ];
    for (const { id, distanceMpc } of seeded) {
      const entry = magnitudes.find((magnitude) => magnitude.id === id);
      if (entry && distanceMpc) expect([id, entry.distanceMpc]).toEqual([id, distanceMpc]);
    }
  });

  it('has one angular radius: here, or in the extents seed', () => {
    const extents = new Set(read<{ id: string }>('galaxy_extents').map(({ id }) => id));
    expect(magnitudes.filter((m) => m.radiusArcsec && extents.has(m.id))).toEqual([]);
  });
});
