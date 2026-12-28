/**
 * writeRingMaps — a steep disc's deprojected maps cut to what the sky can say: along the major axis
 * nothing is smeared, so each map becomes its major-axis profile, one column wide. The structure is
 * then painted from the galaxy's curves. Run after the maps are written, before assembling.
 * Usage: npx tsx tools/galaxy-dust/photoRebuild/writeRingMaps.ts <dustDir> <id> <inclinationDeg>
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import { rawDataPath } from '../../utils/io/rawDataRegistry';
import type { GalaxyDustSeedEntry } from '../@types/GalaxyDustSeedEntry';
import { majorAxisProfile } from '../utils/majorAxisProfile';
import { reviveGalaxyMaps } from '../utils/reviveGalaxyMaps';
import { writeMeasurements } from '../utils/writeMeasurements';

/** Below this the maps keep the minor axis well enough to stand as read (the photo route's bound). */
const STEEP_FROM_DEG = 65;

const [dustDir, id, degrees] = process.argv.slice(2) as [string, string, string];

const measuredOf = (file: string) =>
  JSON.parse(
    readFileSync(join(dustDir, id, 'measured', `${file}.json`), 'utf8'),
    reviveGalaxyMaps,
  ) as GalaxyMeasurements;

const ringed = (file: string, names: readonly (keyof GalaxyMeasurements)[]) => {
  const measured = measuredOf(file);
  const out = { ...measured };
  for (const name of names) {
    const { value, source } = measured[name]!;
    const map = value as GalaxyMap;
    // Every map a route writes is polar.
    const grid = map.grid as Extract<GalaxyMapGrid, { kind: 'polar' }>;
    if (grid.columns === 1) continue;
    const role = name === 'maps.colour' ? 'colour' : 'light';
    const profile = majorAxisProfile(decodeGalaxyMap(map, role), grid);
    Object.assign(out, {
      [name]: {
        value: encodeGalaxyMap(
          profile,
          { ...grid, columns: 1 },
          role,
          map.codes instanceof Uint16Array,
        ),
        source: { ...source, from: `${source.from}; by radius, along the major axis` },
      },
    });
  }
  writeMeasurements(dustDir, id, file, out);
};

if (Number(degrees) >= STEEP_FROM_DEG) {
  ringed('photoLight', ['maps.old', 'maps.young', 'maps.colour']);
  ringed('dustMap', ['maps.dust']);
  const seeds = JSON.parse(
    readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
  ) as GalaxyDustSeedEntry[];
  const armOld = seeds.find((entry) => entry.id === id)?.armOldRatio;
  if (armOld !== undefined) {
    writeMeasurements(dustDir, id, 'photoLight', {
      ...measuredOf('photoLight'),
      'disc.armOld': { value: armOld, source: { kind: 'measured', from: 'the seeds: 3.4 um' } },
    });
  }
  console.log(id, 'maps by radius');
}
