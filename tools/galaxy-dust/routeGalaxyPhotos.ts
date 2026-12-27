/**
 * routeGalaxyPhotos — for every photo-made galaxy, which way its light is rebuilt and what
 * `photoRebuild/` needs to know of it, as one JSON list on stdout.
 * Usage: npx tsx tools/galaxy-dust/routeGalaxyPhotos.ts [galaxy-dust dir]
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { galaxyKey } from '../galaxy-shapes/utils/galaxyKey';
import { readS4gGalaxies } from '../galaxy-shapes/utils/readS4gGalaxies';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { GalaxyMagnitudeSeedEntry } from './@types/GalaxyMagnitudeSeedEntry';
import type { GalaxyMeasurements } from './@types/GalaxyMeasurements';
import { measuredGalaxyIds } from './utils/measuredGalaxyIds';
import { photoRouteOf } from './utils/photoRouteOf';
import { tiltRatioOf } from './utils/tiltRatioOf';

const [dustDir = rawDataPath('galaxy-dust.dir')] = process.argv.slice(2);
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const famous = json(rawDataPath('famous.seed')) as {
  id: string;
  names: string[];
  ra: number;
  dec: number;
  axisRatio?: number;
  positionAngleDeg?: number;
}[];
const magnitudes = json(rawDataPath('galaxy-magnitudes.seed')) as GalaxyMagnitudeSeedEntry[];
const s4g = readS4gGalaxies();

const jobs = [];
for (const id of measuredGalaxyIds(dustDir)) {
  const read = (file: string): GalaxyMeasurements => {
    const path = join(dustDir, id, 'measured', `${file}.json`);
    return existsSync(path) ? (json(path) as GalaxyMeasurements) : {};
  };
  const entry = famous.find((galaxy) => galaxy.id === id);
  const { radiusArcsec, axisRatio: ownRatio } = magnitudes.find((galaxy) => galaxy.id === id) ?? {};
  // Only the photo presets' galaxies state an angular radius: the rest have their own extents.
  if (!entry || radiusArcsec === undefined) continue;
  const published = entry.names.map((name) => s4g.get(galaxyKey(name))).find(Boolean);
  const shape = read('shape');
  const catalogueRatio = ownRatio ?? entry.axisRatio;
  const axisRatios = [
    ...(published ? [1 - published.ellipticity] : []),
    ...(catalogueRatio ? [catalogueRatio] : []),
  ].filter(Number.isFinite);
  const route = photoRouteOf({
    hubbleType: String(shape.hubbleType?.value ?? ''),
    axisRatios,
    arms: (read('trace').arms?.value as readonly unknown[] | undefined)?.length ?? 0,
    barred: shape['bar.length']?.source.kind === 'published',
  });
  jobs.push({
    id,
    // The name S4G lists it under, for its published bar.
    name: entry.names.find((name) => s4g.has(galaxyKey(name))) ?? entry.names[0],
    route,
    raDeg: entry.ra,
    decDeg: entry.dec,
    radiusArcsec,
    axisRatio: tiltRatioOf(catalogueRatio, axisRatios),
    paDeg: entry.positionAngleDeg ?? published?.pa ?? null,
  });
}
console.log(JSON.stringify(jobs));
