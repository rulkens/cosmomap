/**
 * writeSteepDisc — a disc seen too steeply to lay flat, built from published numbers: an exponential
 * disc, its dust, and the bulge's share. Adds them to `measured/inclined.json`, over the fit of
 * measureSpheroid.py.
 * Usage: npx tsx tools/galaxy-dust/photoRebuild/writeSteepDisc.ts <dustDir> <id>...
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import type { SteepDisc } from '../@types/SteepDisc';
import { writeMeasurements } from '../utils/writeMeasurements';

const STEEP_DISCS: Readonly<Record<string, SteepDisc>> = {
  c43: {
    scaleKpc: 4.26,
    bulgeShare: 0.89,
    heightKpc: 0.44,
    from: 'published 3.6 um bulge and disc (Fraternali et al. 2011)',
  },
  c26: {
    scaleKpc: 1.52,
    bulgeShare: 0,
    gr: 0.2,
    heightKpc: 0.246,
    from: 'published scale length, height (Fry et al. 1999) and B-V; a pure thin disc',
  },
  m31: {
    scaleKpc: 5.3,
    bulgeShare: 0.31,
    gr: 0.7,
    ring: { radiusKpc: 10.5, widthKpc: 1.5 },
    from: 'published 3.6 um scale length and B/T (Courteau et al. 2011) and 10 kpc dust ring',
  },
  m104: {
    scaleKpc: 2.28,
    bulgeShare: 0.8,
    ring: { radiusKpc: 6.7, widthKpc: 0.8 },
    from: 'published scale length, B/T and dust ring',
  },
};
/** Dust's scale length over the stars' (Casasola et al. 2017). */
const DUST_SCALE_RATIO = 1.8;
const GRID: GalaxyMapGrid = { kind: 'polar', columns: 192, rings: 128, rMin: 0.02 };

const [dustDir, ...ids] = process.argv.slice(2) as [string, ...string[]];

for (const id of ids) {
  const steep = STEEP_DISCS[id];
  if (!steep) throw new Error(`${id}: no published steep disc`);
  const read = (file: string) =>
    JSON.parse(
      readFileSync(join(dustDir, id, 'measured', `${file}.json`), 'utf8'),
    ) as GalaxyMeasurements;
  // A galaxy too large or too steep for the fit has none: the published numbers are all it has.
  const fit = existsSync(join(dustDir, id, 'measured', 'inclined.json')) ? read('inclined') : {};
  // A disc without a photo preset states its radius with its shape, not its extent.
  const radiusKpc = ['shape', 'extent']
    .filter((file) => existsSync(join(dustDir, id, 'measured', `${file}.json`)))
    .reduce((found, file) => (read(file).radiusKpc?.value as number) ?? found, NaN);
  const source = { kind: 'published', from: steep.from } as const;
  const value = (v: unknown, unit?: 'share' | 'kpc') => ({
    value: v,
    source,
    ...(unit ? { unit } : {}),
  });

  const radiusOf = (cell: number) =>
    radiusKpc * GRID.rMin ** (1 - (Math.floor(cell / GRID.columns) + 0.5) / GRID.rings);
  const map = (at: (kpc: number) => number) =>
    Float32Array.from({ length: GRID.columns * GRID.rings }, (_, cell) => at(radiusOf(cell)));
  const stars = encodeGalaxyMap(
    map((r) => Math.exp(-r / steep.scaleKpc)),
    GRID,
    'light',
    true,
  );
  const { ring } = steep;
  const dust = map((r) =>
    ring
      ? Math.exp(-0.5 * ((r - ring.radiusKpc) / ring.widthKpc) ** 2)
      : Math.exp(-r / (DUST_SCALE_RATIO * steep.scaleKpc)),
  );
  const gr = steep.gr ?? (fit['disc.gr']!.value as number);

  writeMeasurements(dustDir, id, 'inclined', {
    ...fit,
    'disc.light': value(1 - steep.bulgeShare, 'share'),
    'disc.gr': value(gr),
    // An exponential's scale height holds half the light within what the renderer's Gaussian
    // of that sigma does.
    ...(steep.heightKpc ? { 'disc.height': value(steep.heightKpc, 'kpc') } : {}),
    'bulge.light': value(steep.bulgeShare, 'share'),
    'maps.old': value(stars),
    'maps.young': value(stars),
    'maps.colour': value(
      encodeGalaxyMap(
        map(() => gr),
        GRID,
        'colour',
      ),
    ),
    'maps.dust': value(encodeGalaxyMap(dust, GRID, 'light')),
  });
  console.log(id, 'scale', steep.scaleKpc, 'kpc, bulge', steep.bulgeShare);
}
