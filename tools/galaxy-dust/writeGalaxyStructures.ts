/**
 * writeGalaxyStructures — each galaxy's arms, spurs and filaments as `<id>/measured/trace.json`:
 * the finished full-extent annotation, else the dust one, else a trace of its measured dust map, in
 * the frame of its `extent.json`; its centre outlines as `outline.json`. A trace already there is
 * kept unless an annotation replaces it.
 * Usage: npx tsx tools/galaxy-dust/writeGalaxyStructures.ts [galaxyDustDir] [annotationDir]
 */
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyMap } from '../../src/@types/galaxy/GalaxyMap';
import { decodeGalaxyMap } from '../../src/utils/galaxy/decodeGalaxyMap';
import { dustColumnMapToScoreImage } from '../galaxy-renderer/src/matcher/dustScore/dustColumnMapToScoreImage';
import { parseArmNetWeights } from '../galaxy-renderer/src/matcher/learnedTrace/net/parseArmNetWeights';
import { parseGalaxyAnnotation } from '../utils/galaxyStructure/parseGalaxyAnnotation';
import { traceGalaxyStructure } from '../galaxy-renderer/src/matcher/structureTrace/traceGalaxyStructure';
import type { StructureCurve } from '../galaxy-renderer/@types/structure/StructureCurve';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { GalaxyDustSeedEntry } from './@types/GalaxyDustSeedEntry';
import type { GalaxyMeasurements } from './@types/GalaxyMeasurements';
import { approvedBar } from './utils/approvedBar';
import { fullStructure } from './utils/fullStructure';
import { handStructureCurves } from './utils/handStructureCurves';
import { measuredGalaxyIds } from './utils/measuredGalaxyIds';
import { outlineMeasurements } from './utils/outlineMeasurements';
import { reviveGalaxyMaps } from './utils/reviveGalaxyMaps';
import { writeMeasurements } from './utils/writeMeasurements';
import { padOuterRings } from './padOuterRings';

/** The Milky Way preset's radius 1 is 2500 px of its picture, its annotation's 2250. */
const MILKY_WAY_SCALE = 2250 / 2500;

const [dustDir = rawDataPath('galaxy-dust.dir'), handDir = rawDataPath('galaxy-structures.dir')] =
  process.argv.slice(2);
const seed = JSON.parse(
  readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
) as GalaxyDustSeedEntry[];
const extents = JSON.parse(readFileSync(rawDataPath('galaxy-extents.seed'), 'utf8')) as {
  id: string;
  fullRadiusArcsec: number;
  radiusKpc: number;
}[];
const layers = parseArmNetWeights(
  readFileSync(
    new URL('../galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin', import.meta.url),
  ),
);

/** Radius 1 of the annotation's map in the maps' radius 1. */
function handScale(id: string, radiusKpc: number): number {
  if (id === 'owner-milky-way') return MILKY_WAY_SCALE;
  const extent = extents.find((e) => e.id === id);
  const entry = seed.find((e) => e.id === id);
  // Maps not yet rebuilt to the full extent still end where the annotated image does.
  const rebuilt = extent && Math.abs(extent.radiusKpc - radiusKpc) < 0.1;
  if (!rebuilt || !entry?.pixelScaleArcsec) return 1;
  return (entry.discRadiusPx * entry.pixelScaleArcsec) / extent.fullRadiusArcsec;
}

const counts = { hand: 0, traced: 0, kept: 0 };
for (const id of measuredGalaxyIds(dustDir)) {
  const measured = join(dustDir, id, 'measured');
  const read = (file: string): GalaxyMeasurements | null => {
    const path = join(measured, `${file}.json`);
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, 'utf8'), reviveGalaxyMaps) as GalaxyMeasurements;
  };
  const radiusKpc = read('extent')?.radiusKpc?.value as number | undefined;
  if (!radiusKpc) {
    console.log(id, 'skipped: no extent.json');
    continue;
  }
  const annotated = id === 'milky-way' ? 'owner-milky-way' : id;
  // Radius 1 of a full-extent file is the outer radius already: no scale.
  const full = fullStructure(handDir, join(dustDir, id), id);
  const scale = full ? 1 : handScale(annotated, radiusKpc);
  let curves: readonly StructureCurve[] =
    full?.curves ?? handStructureCurves(handDir, annotated, scale);
  let from = full?.from ?? `hand annotation dust-${annotated}`;

  const dustFile = join(handDir, `dust-${annotated}.json`);
  const outlines = full
    ? full.centre
    : existsSync(dustFile)
      ? parseGalaxyAnnotation(readFileSync(dustFile, 'utf8')).centre
      : undefined;
  const centre = read('centre') ?? {};
  if (outlines?.length) {
    const by = `the owner's outline in ${full ? `full-${id}` : `dust-${annotated}`}`;
    writeMeasurements(dustDir, id, 'outline', outlineMeasurements(outlines, scale, centre, by));
  } else if (full && full.centre === undefined && (centre['bar.light']?.value as number) > 0) {
    // Finished with the automatic bar left as the trace tool drew it: the owner approves it.
    writeMeasurements(dustDir, id, 'outline', approvedBar(centre, `full-${id}`));
  } else rmSync(join(measured, 'outline.json'), { force: true });

  if (curves.length > 0) counts.hand++;
  else {
    const map = read('dustMap')?.['maps.dust']?.value as GalaxyMap | undefined;
    if (read('trace') || !map) {
      counts.kept++;
      continue;
    }
    if (map.grid.kind !== 'polar') throw new Error(`${id}: a square dust map`);
    const { columns: az, rings, rMin } = map.grid;
    const column = decodeGalaxyMap(map, 'light');
    const image = dustColumnMapToScoreImage(padOuterRings({ az, rings, column, rMin, rMax: 1 }));
    curves = traceGalaxyStructure(image, layers, { dustMap: true }).map((curve) => ({
      ...curve,
      origin: 'traced',
    }));
    from = "a trace of the galaxy's dust map";
    counts.traced++;
  }
  const value = JSON.parse(
    JSON.stringify(curves, (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)),
  ) as StructureCurve[];
  writeMeasurements(dustDir, id, 'trace', {
    arms: { value, source: { kind: 'measured', from, frameRadiusKpc: radiusKpc } },
  });
}
console.log(counts);
