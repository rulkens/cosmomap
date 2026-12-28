/**
 * assembleGalaxies — each galaxy's measurement files into `<dir>/documents/<id>.json`, its map
 * pictures and maps file, and what each one had to guess. The only writer of a measured galaxy's
 * document.
 * Usage: npm run galaxy:assemble -- [--dir <galaxy-dust>] [id…]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

import { DEFAULT_GALAXY_LOOK } from '../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import {
  LIGHT_MAP_REACH,
  LIGHT_MAP_SIZE,
} from '../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import { GALAXY_MAP_WIDE_BITS } from '../../src/layers/milkyWay/document/data/maps/galaxyMapWideBits.constants';
import { checkGalaxyDocument } from '../../src/layers/milkyWay/document/utils/checkGalaxyDocument';
import { areUnpaintedMaps } from '../../src/layers/milkyWay/document/utils/invent/areUnpaintedMaps';
import { serializeGalaxyDocument } from '../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import type { GalaxyLightGuide } from '../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import type { GalaxyDonor } from '../../src/layers/milkyWay/field/guideDonor/@types/GalaxyDonor';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { StatedBar } from './@types/StatedBar';
import type { StatedYoungShare } from './@types/StatedYoungShare';
import type { GalaxyDustSeedEntry } from './@types/GalaxyDustSeedEntry';
import type { GalaxyMeasurements } from './@types/GalaxyMeasurements';
import { assembleGalaxy } from './utils/assembleGalaxy';
import { buildGalaxyMapsFile } from './utils/buildGalaxyMapsFile';
import { measuredGalaxyIds } from './utils/measuredGalaxyIds';
import { reviveGalaxyMaps } from './utils/reviveGalaxyMaps';
import { writeMapPictures } from './utils/writeMapPictures';

/** The files of the plan's table: anything else in `measured/` is not read. */
const FILES = [
  'extent',
  'photoLight',
  'centre',
  'dustMap',
  'trace',
  'lineLight',
  'youngLight',
  'warp',
  'shape',
  'outline',
  'magnitude',
  'spheroid',
  'inclined',
];

/** A centre off by more than this from its source picture is drawn twice, or lost. */
const CENTRE_TOLERANCE = 0.05;
/** A measured galaxy's light map cells are no coarser than this. */
const CELL_PC = 60;

const argv = process.argv.slice(2);
const at = argv.indexOf('--dir');
const dustDir = at < 0 ? rawDataPath('galaxy-dust.dir') : argv[at + 1]!;
const named = argv.filter((_, i) => at < 0 || (i !== at && i !== at + 1));

const library = (file: string) =>
  new Uint8Array(
    gunzipSync(readFileSync(new URL(`../galaxy-renderer/src/data/${file}`, import.meta.url))),
  );
const { donors } = JSON.parse(
  readFileSync(new URL('../galaxy-renderer/src/data/galaxyDonors.json', import.meta.url), 'utf8'),
) as { donors: GalaxyDonor[] };
const { irregulars } = JSON.parse(new TextDecoder().decode(library('galaxyIrregulars.bin'))) as {
  irregulars: GalaxyLightGuide[];
};
const seeds = JSON.parse(
  readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
) as GalaxyDustSeedEntry[];
const bars = JSON.parse(readFileSync(rawDataPath('galaxy-bars.seed'), 'utf8')) as StatedBar[];
const youngShares = JSON.parse(
  readFileSync(rawDataPath('galaxy-young-shares.seed'), 'utf8'),
) as StatedYoungShare[];
const famous = JSON.parse(readFileSync(rawDataPath('famous.seed'), 'utf8')) as {
  id: string;
  names: string[];
  commonName?: string;
}[];

mkdirSync(join(dustDir, 'documents'), { recursive: true });
let written = 0;
for (const id of named.length > 0 ? named : measuredGalaxyIds(dustDir)) {
  const files: Record<string, GalaxyMeasurements> = {};
  for (const file of FILES) {
    const path = join(dustDir, id, 'measured', `${file}.json`);
    if (existsSync(path)) {
      files[`${file}.json`] = JSON.parse(readFileSync(path, 'utf8'), reviveGalaxyMaps);
    }
  }
  const dust = seeds.find((entry) => entry.id === (id === 'milky-way' ? 'owner-milky-way' : id));
  const listed = famous.find((entry) => entry.id === id);
  try {
    const { galaxy, report, centre } = assembleGalaxy(
      id,
      {
        name: dust?.galaxy ?? listed?.commonName ?? listed?.names[0],
        bar: bars.find((entry) => entry.id === id),
        youngShare: youngShares.find((entry) => entry.id === id)?.youngShare,
      },
      files,
      { donors, irregulars },
    );
    const lookPath = join(dustDir, id, 'measured', 'mapLook.json');
    // What a route says of how its maps are to be drawn.
    const map = existsSync(lookPath) ? JSON.parse(readFileSync(lookPath, 'utf8')) : {};
    // A measured picture whose default cells would pass CELL_PC takes the finer light map.
    const coarse =
      Object.values(files).some((file) => file['maps.old']) &&
      (galaxy.radiusKpc * 2000 * LIGHT_MAP_REACH) / LIGHT_MAP_SIZE > CELL_PC;
    const quality = { ...DEFAULT_GALAXY_LOOK.map.quality };
    if (coarse) quality.lightMapSize = 2 * LIGHT_MAP_SIZE;
    const look = { ...DEFAULT_GALAXY_LOOK, map: { ...DEFAULT_GALAXY_LOOK.map, quality, ...map } };
    const file = areUnpaintedMaps(galaxy.maps)
      ? null
      : { name: `${id}.maps.bin`, wideBits: GALAXY_MAP_WIDE_BITS };
    const maps = { ...galaxy.maps, file };
    const document = { version: 7, galaxy: { ...galaxy, maps }, look } as const;
    checkGalaxyDocument(document);
    const path = join(dustDir, 'documents', `${id}.json`);
    writeFileSync(path, serializeGalaxyDocument(document));
    if (file) {
      const pictures = join(dustDir, 'maps', id);
      await writeMapPictures(pictures, maps);
      await buildGalaxyMapsFile(path, pictures);
    }
    written++;
    const off = Math.abs(centre - 1) > CENTRE_TOLERANCE;
    if (off) process.exitCode = 1;
    const line = `central light ${centre.toFixed(3)} x the source picture's${off ? ': OFF' : ''}`;
    console.log(id, `\n  ${[line, ...report].join('\n  ')}`);
  } catch (error) {
    console.log(id, `refused: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
console.log(written, 'documents');
