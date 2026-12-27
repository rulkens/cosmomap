/**
 * writeGalaxyDonor — one donor's trace (the tracer's, a person's, or either corrected by the
 * seed's `traceEdits`), dust guide, coverage and light guide, into `<outDir>/<id>/`.
 * Usage: npx tsx tools/galaxy-dust/donors/writeGalaxyDonor.ts <rawDir> <outDir> <structuresDir> <id…>
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { binDustColumn } from '../../../src/layers/milkyWay/field/dustGen/guide/binDustColumn';
import { buildDustLibrary } from '../../../src/layers/milkyWay/field/dustGen/guide/buildDustLibrary';
import { completeDustGuide } from '../../../src/layers/milkyWay/field/dustGen/guide/completeDustGuide';
import { encodeDustGuide } from '../../../src/layers/milkyWay/field/dustGen/guide/encodeDustGuide';
import { splitDustGuide } from '../../../src/layers/milkyWay/field/dustGen/guide/splitDustGuide';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../../src/layers/milkyWay/field/mixture/utils/galaxyFieldMixture';
import { structureFromTrace } from '../../../src/layers/milkyWay/field/structure/utils/structureFromTrace';
import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import { dustColumnMapToScoreImage } from '../../galaxy-renderer/src/matcher/dustScore/dustColumnMapToScoreImage';
import { parseArmNetWeights } from '../../galaxy-renderer/src/matcher/learnedTrace/net/parseArmNetWeights';
import { traceGalaxyStructure } from '../../galaxy-renderer/src/matcher/structureTrace/traceGalaxyStructure';
import type { GalaxyDonorSeedEntry } from '../@types/GalaxyDonorSeedEntry';
import { padOuterRings } from '../padOuterRings';
import { measureHandCurve } from './measureHandCurve';

const AZ = 192;
const RINGS = 64;

const [rawDir, outDir, structuresDir, ...ids] = process.argv.slice(2) as [string, string, string];
const seed = JSON.parse(
  readFileSync('data/seeds/galaxy_dust_donors.seed.json', 'utf8'),
) as GalaxyDonorSeedEntry[];
const layers = parseArmNetWeights(
  readFileSync(
    new URL(
      '../../galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin',
      import.meta.url,
    ),
  ),
);

function readMap(folder: string) {
  const grid = JSON.parse(readFileSync(join(folder, 'column.json'), 'utf8')) as {
    az: number;
    rings: number;
    rMin: number;
    rMax: number;
  };
  const column = new Float32Array(new Uint8Array(readFileSync(join(folder, 'column.f32'))).buffer);
  const covered = new Uint8Array(readFileSync(join(folder, 'coverage.u8')));
  return { grid, column, covered };
}

function traceOf(
  entry: GalaxyDonorSeedEntry,
  { grid, column, covered }: ReturnType<typeof readMap>,
) {
  if (entry.userTrace) {
    const { file, radiusArcsec } = entry.userTrace;
    const scale = radiusArcsec / (entry.discRadiusPx * entry.pixelScaleArcsec);
    const { curves } = JSON.parse(readFileSync(join(structuresDir, file), 'utf8')) as {
      curves: GalaxyCurve[];
    };
    return curves.map((curve) => ({
      ...curve,
      nodes: curve.nodes.map((n) => ({ ...n, radius: n.radius * scale, width: n.width * scale })),
      handCorrected: true,
      source: 'user',
    }));
  }
  const image = dustColumnMapToScoreImage(padOuterRings({ ...grid, column }));
  const coverage = dustColumnMapToScoreImage(
    padOuterRings({ ...grid, column: Float32Array.from(covered, (v) => (v ? 1 : 0)) }),
  ).column.map((v) => (v > 0.99 ? 1 : 0));
  const { drop = [], add = [] } = entry.traceEdits ?? {};
  const traced = traceGalaxyStructure(image, layers, { coverage, dustMap: true });
  const kept = traced.filter((_, i) => drop !== 'all' && !drop.includes(i));
  return [
    ...kept.map((curve) => {
      const parent = curve.parent === null ? -1 : kept.indexOf(traced[curve.parent]!);
      return {
        ...curve,
        parent: parent < 0 ? null : parent,
        handCorrected: false,
        source: `tracer#${traced.indexOf(curve)}`,
      };
    }),
    ...add.map(({ kind, points }) => ({
      kind,
      parent: null,
      significance: 1,
      nodes: measureHandCurve(points, { ...grid, column }),
      handCorrected: true,
      source: 'hand',
    })),
  ];
}

function guideOf(
  { grid, column, covered }: ReturnType<typeof readMap>,
  curves: readonly GalaxyCurve[],
) {
  const guide = binDustColumn(
    { width: grid.az, height: grid.rings, rMin: grid.rMin, column, coverage: covered },
    AZ,
    RINGS,
  );
  const target = { guide, structure: structureFromTrace(curves, DEFAULT_GALAXY_FIELD_TUNING) };
  return { grid, target };
}

for (const id of ids) {
  const entry = seed.find((e) => e.id === id)!;
  const derived = join(rawDir, id, 'derived');
  const map = readMap(derived);
  const curves = traceOf(entry, map);
  const { grid, target } = guideOf(map, curves);
  // Holes are filled from this galaxy's own measured cells: nothing is borrowed from another.
  const library = buildDustLibrary([splitDustGuide(target, grid.rMin)], AZ, RINGS);
  const { bytes, max } = encodeDustGuide(completeDustGuide(target, library, grid.rMin, 1));
  const out = join(outDir, id);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'guide.u8'), bytes);
  writeFileSync(
    join(out, 'guide.json'),
    JSON.stringify({ az: AZ, rings: RINGS, rMin: grid.rMin, rMax: grid.rMax, max }),
  );
  writeFileSync(
    join(out, 'coverage.u8'),
    Uint8Array.from(target.guide.coverage, (share) => Math.round(255 * share)),
  );
  copyFileSync(join(derived, 'light.json'), join(out, 'light.json'));
  writeFileSync(
    join(out, 'trace.json'),
    JSON.stringify({
      tracer: entry.userTrace ? 'user' : 'structure-trace-3',
      disc: { radiusArcsec: entry.discRadiusPx * entry.pixelScaleArcsec },
      curves,
    }),
  );
  console.log(id, curves.map((c, i) => `${i}:${c.kind}${c.handCorrected ? '*' : ''}`).join(' '));
}
