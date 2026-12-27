/**
 * writeGalaxyDustGuide — bin every extracted column map into the renderer's dust guide, fill what
 * the image does not measure, and write `<id>/derived/guide.u8` (12 KB) with its scaling in
 * `guide.json`, plus `library.json`, what an invented galaxy is quilted from. A galaxy that becomes
 * a document also gets `<id>/measured/dustMap.json`, its nucleus capped; `derived/nucleus.f32`
 * (nuclearDust.py) then stands for the column; `derived/sharp.f32` owns the dust map instead.
 * Usage: npx tsx tools/galaxy-dust/writeGalaxyDustGuide.ts [galaxyDustDir]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { encodeGalaxyMap } from '../../src/utils/galaxy/encodeGalaxyMap';
import { binDustColumn } from '../../src/layers/milkyWay/field/dustGen/guide/binDustColumn';
import { buildDustLibrary } from '../../src/layers/milkyWay/field/dustGen/guide/buildDustLibrary';
import { completeDustGuide } from '../../src/layers/milkyWay/field/dustGen/guide/completeDustGuide';
import { encodeDustGuide } from '../../src/layers/milkyWay/field/dustGen/guide/encodeDustGuide';
import { splitDustGuide } from '../../src/layers/milkyWay/field/dustGen/guide/splitDustGuide';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../src/layers/milkyWay/field/mixture/utils/galaxyFieldMixture';
import { structureFromTrace } from '../../src/layers/milkyWay/field/structure/utils/structureFromTrace';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { GalaxyDustSeedEntry } from './@types/GalaxyDustSeedEntry';
import type { GalaxyMeasurements } from './@types/GalaxyMeasurements';
import { capNucleusColumn } from './utils/capNucleusColumn';
import { UNCAPPED_NUCLEI } from './utils/uncappedNuclei.constants';
import { writeMeasurements } from './utils/writeMeasurements';

const AZ = 192;
const RINGS = 64;
/** Galaxies a library keeps patches of; each adds about 50 KB to a tuning. */
const LIBRARY_SIZE = 24;
const dustDir = process.argv[2] ?? rawDataPath('galaxy-dust.dir');
const seed = JSON.parse(
  readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
) as GalaxyDustSeedEntry[];

const columnOf = (folder: string): string => {
  const held = join(folder, 'nucleus.f32');
  return existsSync(held) ? held : join(folder, 'column.f32');
};

const galaxies = seed.flatMap(({ id, galaxy, heldOut }) => {
  const folder = join(dustDir, id, 'derived');
  if (!existsSync(join(folder, 'column.f32')) || !existsSync(join(folder, 'trace.json'))) return [];
  const grid = JSON.parse(readFileSync(join(folder, 'column.json'), 'utf8')) as {
    az: number;
    rings: number;
    rMin: number;
    rMax: number;
  };
  const coverage = new Uint8Array(readFileSync(join(folder, 'coverage.u8')));
  const guide = binDustColumn(
    {
      width: grid.az,
      height: grid.rings,
      rMin: grid.rMin,
      column: new Float32Array(new Uint8Array(readFileSync(columnOf(folder))).buffer),
      coverage,
    },
    AZ,
    RINGS,
  );
  const { curves } = JSON.parse(readFileSync(join(folder, 'trace.json'), 'utf8'));
  const target = { guide, structure: structureFromTrace(curves, DEFAULT_GALAXY_FIELD_TUNING) };
  const seen = guide.coverage.reduce((total, share) => total + share, 0);
  const parts = splitDustGuide(target, grid.rMin);
  return [{ id, galaxy, heldOut, folder, grid, target, parts, seen }];
});

// Held-out galaxies are never borrowed from, and the best measured ones lead.
const lenders = galaxies.filter(({ heldOut }) => !heldOut).sort((a, b) => b.seen - a.seen);
const libraryOf = (without: string | null) =>
  buildDustLibrary(
    lenders
      .filter(({ galaxy }) => galaxy !== without)
      .slice(0, LIBRARY_SIZE)
      .map(({ parts }) => parts),
    AZ,
    RINGS,
  );

for (const [i, { id, galaxy, folder, grid, target }] of galaxies.entries()) {
  const complete = completeDustGuide(target, libraryOf(galaxy), grid.rMin, i + 1);
  const { bytes, max } = encodeDustGuide(complete);
  writeFileSync(join(folder, 'guide.u8'), bytes);
  writeFileSync(
    join(folder, 'guide.json'),
    JSON.stringify({ az: AZ, rings: RINGS, rMin: grid.rMin, rMax: grid.rMax, max }),
  );
  writeDustMap(id, complete.column, grid.rMin);
  console.log(id, `${bytes.length} bytes`);
}

/** `dustMap.json`, unless this column is not framed to the galaxy's radius. */
function writeDustMap(id: string, column: Float32Array, rMin: number): void {
  // A galaxy with a sharp column has its dust map from writeSharpDustMaps.ts.
  if (existsSync(join(dustDir, id, 'derived', 'sharp.f32'))) return;
  const entry = seed.find((e) => e.id === id)!;
  const extent = join(dustDir, id, 'measured', 'extent.json');
  const radiusKpc = existsSync(extent)
    ? ((JSON.parse(readFileSync(extent, 'utf8')) as GalaxyMeasurements).radiusKpc!.value as number)
    : null;
  if (radiusKpc === null && !entry.hubbleType) return;
  const arcsec = entry.discRadiusPx * (entry.pixelScaleArcsec ?? 0);
  const imageKpc = (arcsec / 206265) * (entry.distanceMpc ?? 0) * 1000;
  if (radiusKpc !== null && imageKpc > 0 && Math.abs(imageKpc / radiusKpc - 1) > 0.02) {
    console.log(
      id,
      `dustMap.json kept: the column spans ${imageKpc.toFixed(1)} of ${radiusKpc} kpc`,
    );
    return;
  }
  const light = join(dustDir, id, 'derived', 'light.json');
  const av = existsSync(light)
    ? (JSON.parse(readFileSync(light, 'utf8')) as { dustAv?: number }).dustAv
    : undefined;
  const source = { kind: 'measured' as const, from: entry.files[0]!.name };
  const capped = UNCAPPED_NUCLEI.includes(id) ? column : capNucleusColumn(column, AZ, rMin);
  writeMeasurements(dustDir, id, 'dustMap', {
    'maps.dust': {
      value: encodeGalaxyMap(capped, { kind: 'polar', columns: AZ, rings: RINGS, rMin }, 'light'),
      source,
    },
    ...(av !== undefined && { 'dust.meanAv': { value: av, source } }),
  });
}

writeFileSync(join(dustDir, 'library.json'), JSON.stringify(libraryOf(null)));
