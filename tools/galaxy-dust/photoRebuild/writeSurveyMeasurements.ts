/**
 * writeSurveyMeasurements — what buildSurveyGalaxy.py read off a cutout, as the galaxy's
 * measurement files, in place of the ones its photo preset made. Its traced arms go too: they
 * sit in that preset's frame, and writeGalaxyStructures traces the new dust map.
 * Usage: npx tsx tools/galaxy-dust/photoRebuild/writeSurveyMeasurements.ts <work> <dustDir> <id>...
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import { discExtent } from '../utils/discExtent';
import { writeGuideMeasurements } from '../utils/writeGuideMeasurements';
import { writeMeasurements } from '../utils/writeMeasurements';

/**
 * The extractor's column cells a stored dust cell averages, each way: 768 x 256, the finest the
 * dust network refines; only a map at the ISM map's own size goes past it.
 */
const POOL = 2;

const [work, dustDir, ...ids] = process.argv.slice(2) as [string, string, ...string[]];

for (const id of ids) {
  const derived = join(work, id, 'derived');
  const { survey, from, fullArcsec } = JSON.parse(
    readFileSync(join(derived, 'survey.json'), 'utf8'),
  ) as { survey?: string; from?: string; fullArcsec?: number };
  // The infrared route states no disc size of its own.
  if (fullArcsec !== undefined && survey !== undefined) {
    const measured = join(dustDir, id, 'measured');
    const { luminosity } = JSON.parse(
      readFileSync(join(measured, 'magnitude.json'), 'utf8'),
    ) as GalaxyMeasurements;
    // The distance its light was stated at.
    const distanceMpc = Number(/ at ([\d.]+) Mpc/.exec(luminosity!.source.from)![1]);
    writeMeasurements(dustDir, id, 'extent', {
      radiusKpc: discExtent(fullArcsec, distanceMpc, survey),
    });
  }
  const source = { kind: 'measured', from: from ?? `a ${survey} g,r cutout` } as const;
  const value = (v: unknown) => ({ value: v, source });
  const guide = JSON.parse(readFileSync(join(derived, 'guide.json'), 'utf8')) as GalaxyLightGuide;
  const { youngShare, gr, bulgeShare, barShare } = writeGuideMeasurements(
    dustDir,
    id,
    guide,
    source,
  );

  const cells = JSON.parse(readFileSync(join(derived, 'column.json'), 'utf8')) as {
    az: number;
    rings: number;
    rMin: number;
  };
  const bytes = readFileSync(join(derived, 'column.f32'));
  const column = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const columns = cells.az / POOL;
  const rings = cells.rings / POOL;
  const pooled = new Float32Array(columns * rings);
  column.forEach((amount, cell) => {
    const ring = Math.floor(cell / cells.az / POOL);
    pooled[ring * columns + Math.floor((cell % cells.az) / POOL)]! += amount;
  });
  const dustPath = join(dustDir, id, 'measured', 'dustMap.json');
  const before = JSON.parse(readFileSync(dustPath, 'utf8')) as GalaxyMeasurements;
  writeMeasurements(dustDir, id, 'dustMap', {
    ...before,
    'maps.dust': value(
      encodeGalaxyMap(pooled, { kind: 'polar', columns, rings, rMin: cells.rMin }, 'light'),
    ),
  });

  // The light is the photo, fine structure and all: the renderer's dust network adds none of
  // its own over it (dark spots otherwise).
  writeFileSync(join(dustDir, id, 'measured', 'mapLook.json'), '{ "dustDetail": 0 }\n');

  // Files another route wrote would speak over this one's.
  for (const file of ['trace', 'outline', 'lineLight', 'inclined', 'spheroid']) {
    rmSync(join(dustDir, id, 'measured', `${file}.json`), { force: true });
  }
  console.log(
    id,
    'bulge',
    bulgeShare.toFixed(2),
    'bar',
    barShare.toFixed(2),
    'young',
    youngShare.toFixed(2),
    'g-r',
    gr.toFixed(2),
  );
}
