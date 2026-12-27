/**
 * dumpNodeFeatures — the node model's training rows: one per node of every curve the tracer
 * proposes on a marked image, as [fit weight, on an arm, ...features] floats.
 * Usage: npx tsx tools/arm-tracer-training/dumpNodeFeatures.ts <out dir> [--synth <nodeSynth dir>]
 *   [--maps <galaxy-dust dir>] [--truth <galaxy-truth/truth dir>]
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

import type { GalaxyCurve } from '../../src/@types/galaxy/GalaxyCurve';
import { dustColumnMapToScoreImage } from '../galaxy-renderer/src/matcher/dustScore/dustColumnMapToScoreImage';
import { parseArmNetWeights } from '../galaxy-renderer/src/matcher/learnedTrace/net/parseArmNetWeights';
import { gridToDisc } from '../galaxy-renderer/src/matcher/structureTrace/grid/gridToDisc';
import { judgeProposals } from '../galaxy-renderer/src/matcher/structureTrace/judgeProposals';
import { TRACE_MIN_ROW } from '../galaxy-renderer/src/matcher/structureTrace/structureTrace.constants';
import { padOuterRings } from '../galaxy-dust/padOuterRings';
import { sampleCurve } from '../../src/utils/galaxy/structure/curves/nodes/sampleCurve';
import { indexedCurves } from '../../src/utils/galaxy/structure/curves/indexedCurves';
import { parseGalaxyAnnotation } from '../utils/galaxyStructure/parseGalaxyAnnotation';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { NodeTruthPoint } from './@types/NodeTruthPoint';
import type { NodeTrainingImage } from './@types/NodeTrainingImage';

/** Volunteers leave arms out, so their unmarked sky counts for less. */
const VOLUNTEER_NEGATIVE = 0.4;
const NO_ARM_TYPES = ['elliptical', 'lenticular', 'irregular'];
const NO_ARM_PER_TYPE = 30;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { synth: { type: 'string' }, maps: { type: 'string' }, truth: { type: 'string' } },
});
const [out] = positionals;
if (!out) throw new Error('usage: dumpNodeFeatures.ts <out dir> [--synth dir] [--maps] [--truth]');
const maps = values.maps ?? rawDataPath('galaxy-dust.dir');
const truth = values.truth ?? join(rawDataPath('galaxy-truth.dir'), 'truth');
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const floats = (path: string) => new Float32Array(new Uint8Array(readFileSync(path)).buffer);

/** Points every 0.008 disc radii along a line, each with its width and whether it counts. */
function dense(
  x: readonly number[],
  y: readonly number[],
  width: (i: number) => number,
  unsure: (i: number) => boolean,
): NodeTruthPoint[] {
  return x.slice(1).flatMap((to, i) => {
    const count = Math.max(1, Math.round(Math.hypot(to - x[i]!, y[i + 1]! - y[i]!) / 0.008));
    return Array.from({ length: count }, (_, k) => ({
      x: x[i]! + ((to - x[i]!) * k) / count,
      y: y[i]! + ((y[i + 1]! - y[i]!) * k) / count,
      width: width(i),
      unsure: unsure(i),
    }));
  });
}

const fromCurves = (curves: readonly GalaxyCurve[]): NodeTruthPoint[] =>
  curves.flatMap(({ kind, nodes }) =>
    dense(
      nodes.map((n) => n.radius * Math.cos(n.angle)),
      nodes.map((n) => n.radius * Math.sin(n.angle)),
      (i) => nodes[i]!.width,
      (i) => kind !== 'arm' || 'unsure' in nodes[i]!,
    ),
  );

function fromPolar(az: number, rings: number, column: Float32Array, covered: Float32Array) {
  const grid = { az, rings, rMin: 0.02, rMax: 1 };
  const image = dustColumnMapToScoreImage(padOuterRings({ ...grid, column }));
  const coverage = dustColumnMapToScoreImage(
    padOuterRings({ ...grid, column: covered }),
  ).column.map((v) => (v > 0.99 ? 1 : 0));
  return { image, options: { coverage } };
}

/** The hand-marked dust maps. */
function markedMaps(): NodeTrainingImage[] {
  const seeds = rawDataPath('galaxy-structures.dir');
  return readdirSync(seeds)
    .filter((f) => f.startsWith('dust-') && f.endsWith('.json'))
    .flatMap((file) => {
      const id = file.slice('dust-'.length, -'.json'.length);
      const folder = join(maps, id, 'derived');
      const name = existsSync(join(folder, 'column.f32')) ? 'column' : 'arms';
      if (!existsSync(join(folder, `${name}.f32`))) return [];
      const { arms } = parseGalaxyAnnotation(readFileSync(join(seeds, file), 'utf8'));
      return [
        {
          id,
          set: 'maps',
          // One galaxy's several maps must not straddle a fold.
          group: /m51|milky|ngc3783/.exec(id)?.[0] ?? id,
          negativeWeight: 1,
          tolerance: (width: number) => Math.max(0.03, width / 2),
          truth: fromCurves(indexedCurves(arms ?? [])),
          load: () => {
            const grid = json(join(folder, `${name}.json`));
            const covered = readFileSync(join(folder, 'coverage.u8'));
            return fromPolar(
              grid.az,
              grid.rings,
              floats(join(folder, `${name}.f32`)),
              Float32Array.from(covered, (v) => (v ? 1 : 0)),
            );
          },
        },
      ];
    });
}

/** Galaxy Zoo: 3D's tuning split: volunteers' arms on SDSS discs. */
function volunteerArms(): NodeTrainingImage[] {
  const index = json(join(truth, 'arms', 'index.json')) as {
    id: string;
    split: string;
    grade: string;
    dir: string;
  }[];
  return index
    .filter((e) => e.split === 'tune' && e.grade !== 'dropped')
    .map((e) => ({
      id: e.id,
      set: 'arms',
      group: e.id,
      negativeWeight: VOLUNTEER_NEGATIVE,
      tolerance: () => 0.07,
      truth: fromCurves(json(join(truth, e.dir, 'curves.json'))),
      load: async () => {
        const raw = (name: string) =>
          sharp(join(truth, e.dir, name))
            .raw()
            .toBuffer({ resolveWithObject: true });
        const [light, seen] = [await raw('polar.png'), await raw('coverage.png')];
        const { width, height, channels } = light.info;
        return fromPolar(
          width,
          height,
          Float32Array.from({ length: width * height }, (_, i) => light.data[i * channels]! / 255),
          Float32Array.from({ length: width * height }, (_, i) =>
            seen.data[i * seen.info.channels]! > 127 ? 1 : 0,
          ),
        );
      },
    }));
}

/** Galaxies EFIGI calls armless. */
function armlessGalaxies(): NodeTrainingImage[] {
  const index = json(join(truth, 'types', 'index.json')) as {
    id: string;
    split: string;
    type: string;
    file: string;
    d25Arcsec: number;
    arcsecPerPx: number;
    paDeg: number | null;
    axisRatio: number | null;
  }[];
  return NO_ARM_TYPES.flatMap((type) =>
    index
      .filter((e) => e.split === 'tune' && e.type === type && e.d25Arcsec > 0)
      .slice(0, NO_ARM_PER_TYPE),
  ).map((e) => ({
    id: e.id,
    set: 'armless',
    group: e.id,
    negativeWeight: 1,
    tolerance: () => 0.05,
    truth: [],
    load: async () => {
      const { data, info } = await sharp(join(truth, e.file))
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const pa = ((e.paDeg ?? 0) * Math.PI) / 180;
      return {
        image: {
          width: info.width,
          height: info.height,
          column: Float32Array.from(
            { length: info.width * info.height },
            (_, i) => (data[i * info.channels]! / 255) ** 2.2,
          ),
          centerX: info.width / 2,
          centerY: info.height / 2,
          radius: e.d25Arcsec / 2 / e.arcsecPerPx,
        },
        options: {
          inclination: Math.acos(Math.min(1, Math.max(0.3, e.axisRatio ?? 1))),
          majorAxisAngle: Math.atan2(-Math.cos(pa), -Math.sin(pa)),
        },
      };
    },
  }));
}

function synthetic(folder: string): NodeTrainingImage[] {
  return readdirSync(folder)
    .filter((f) => f.endsWith('.json'))
    .map((file) => {
      const id = `syn-${file.slice(0, -'.json'.length)}`;
      const g = json(join(folder, file));
      const curves = g.curves as { x: number[]; y: number[]; width: number; unsure: boolean[] }[];
      return {
        id,
        set: curves.length > 0 ? 'synthetic' : 'noise',
        group: id,
        negativeWeight: 1,
        tolerance: (width: number) => Math.max(0.03, width / 2),
        truth: curves.flatMap((c) =>
          dense(
            c.x,
            c.y,
            () => c.width,
            (i) => c.unsure[i]!,
          ),
        ),
        load: () => ({
          image: {
            width: g.size,
            height: g.size,
            column: floats(join(folder, file.replace('.json', '.f32'))),
            centerX: g.cx,
            centerY: g.cy,
            radius: g.radius,
          },
          options: { inclination: g.inclination, majorAxisAngle: g.positionAngle },
        }),
      };
    });
}

const layers = parseArmNetWeights(
  readFileSync(
    new URL('../galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin', import.meta.url),
  ),
);
const images = [
  ...markedMaps(),
  ...volunteerArms(),
  ...armlessGalaxies(),
  ...(values.synth ? synthetic(values.synth) : []),
];
mkdirSync(out, { recursive: true });
for (const item of images) {
  const { image, options } = await item.load();
  const { side, proposals, features } = judgeProposals(image, layers, options);
  const rows: number[] = [];
  proposals.forEach(({ columns, rows: at }, c) =>
    features[c]!.forEach((node, n) => {
      const [x, y] = gridToDisc({ column: side.sense * columns[n]!, row: at[n]! });
      let arm = false;
      let ignored = false;
      for (const t of item.truth) {
        if (Math.hypot(t.x - x, t.y - y) >= item.tolerance(t.width)) continue;
        if (t.unsure) ignored = true;
        else arm = true;
      }
      const weight =
        at[n]! < TRACE_MIN_ROW || (!arm && ignored) ? 0 : arm ? 1 : item.negativeWeight;
      rows.push(weight, arm ? 1 : 0, ...node);
    }),
  );
  writeFileSync(join(out, `${item.id}.f32`), Float32Array.from(rows));
  console.log(item.set, item.id, rows.length / (2 + (features[0]?.[0]?.length ?? 1)));
}
writeFileSync(
  join(out, 'items.json'),
  JSON.stringify(images.map(({ id, set, group }) => ({ id, set, group }))),
);
