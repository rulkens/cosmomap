/**
 * buildShapeDistributions — turns the VizieR tables of `fetchShapeTables` into the workbench's
 * one table of shape statistics, each value in the unit of the param it describes; the disc light's
 * spreads come from the measured galaxy documents.
 * Usage: npx tsx tools/galaxy-shapes/buildShapeDistributions.ts [galaxy-dust dir]
 */
import { writeFileSync } from 'node:fs';

import { SHAPE_PROBABILITIES } from '../galaxy-renderer/src/data/shapeProbabilities.constants';
import { SHAPE_UNITS } from '../../src/layers/milkyWay/document/data/shapeUnits.constants';
import type { ShapeGroup } from '../../src/layers/milkyWay/document/@types/ShapeGroup';
import type { ShapeValueName } from '../../src/layers/milkyWay/document/@types/ShapeValueName';
import { quantilesOf } from './utils/quantilesOf';
import type { ShapeDistribution } from '../../src/layers/milkyWay/document/@types/ShapeDistribution';
import { radToDeg } from '../../src/utils/math/radToDeg';
import { mulberry32 } from '../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyCategory } from '../../src/@types/galaxy/GalaxyCategory';
import { randomWarp } from '../galaxy-renderer/src/data/randomWarp';
import { warpDegrees } from '../../src/layers/milkyWay/document/utils/shape/warpDegrees';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import { rankCorrelation } from './utils/rankCorrelation';
import { readMeasuredLight } from './utils/readMeasuredLight';
import { readS4gGalaxies } from './utils/readS4gGalaxies';
import { readShapeTable } from './utils/readShapeTable';

const OUT = 'src/layers/milkyWay/document/data/shapeDistributions.constants.ts';
const CORRELATIONS_OUT = 'src/layers/milkyWay/document/data/shapeCorrelations.constants.ts';
/** Below this many galaxies a group shows no statistics. */
const MIN_N = 20;
const GROUPS: readonly ShapeGroup[] = ['E', 'S0', 'Sa', 'Sb', 'Sc', 'Irr'];

const read = readShapeTable;
const num = (cell: string | undefined): number => (cell ? Number(cell) : NaN);
const s4g = readS4gGalaxies();

const samples = new Map<string, { values: number[]; source: string }>();
const add = (group: ShapeGroup, param: ShapeValueName, value: number, source: string): void => {
  const at = `${group}/${param}`;
  const sample = samples.get(at) ?? { values: [], source };
  sample.values.push(value);
  samples.set(at, sample);
};
const SOURCE_OF: Partial<Record<ShapeValueName, string>> = {
  radiusKpc: 's4gRadius',
  'disc.scaleLength': 's4gDisc',
  'disc.height': 's4gEdgeOn',
  'bulge.radius': 's4gBulge',
  'bulge.lightShare': 's4gBulge',
  'bar.length': 's4gBars',
  'arms.pitch': 's4gPitch',
};
for (const galaxy of s4g.values()) {
  for (const [param, value] of Object.entries(galaxy.values) as [ShapeValueName, number][]) {
    if (Number.isFinite(value)) add(galaxy.group, param, value, SOURCE_OF[param]!);
  }
}

// ATLAS3D: ellipticals' size. The drawn spheroid's half-light radius is 0.28 of `radius`.
for (const row of read('atlas3d')) {
  const [t, logRe, d] = [num(row['T-type']), num(row['log(Re)']), num(row.Dist)];
  if (!(t <= -3.5) || !Number.isFinite(logRe + d)) continue;
  const reKpc = (10 ** logRe * d * Math.PI) / 648;
  add('E', 'radiusKpc', reKpc / 0.28, 'atlas3d');
}

// Harris+2013, galaxies only: the dwarfs below M_V = -18 are not what the workbench draws.
for (const row of read('globulars', 'J_ApJ_772_82_table1')) {
  const [count, v] = [num(row.Ngc), num(row.VMag)];
  const type = row.MType ?? '';
  if (!(v < -18) || !(count > 0) || /^d/.test(type)) continue;
  // Too few spirals per stage to bin, so Sa, Sb and Sc share one sample.
  const groups: readonly ShapeGroup[] = /^c?E/.test(type)
    ? ['E']
    : /S0/.test(type)
      ? ['S0']
      : /^(Irr|Im|Sm|SBm)/.test(type)
        ? ['Irr']
        : /^S[AB]*[a-d]/.test(type)
          ? ['Sa', 'Sb', 'Sc']
          : [];
  for (const group of groups) add(group, 'globulars.count', count, 'harris');
}

/** `group/name`; value names hold dots, so the group is split off with a slash. */
const splitAt = (at: string): [ShapeGroup, ShapeValueName] =>
  at.split('/') as [ShapeGroup, ShapeValueName];

const table: Record<string, Record<string, unknown>> = {};
for (const group of GROUPS) {
  table[group] = {};
  for (const [at, { values, source }] of samples) {
    const [owner, param] = splitAt(at);
    if (owner !== group || values.length < MIN_N) continue;
    const q = quantilesOf(values, SHAPE_PROBABILITIES).map((v) => Number(v.toPrecision(3)));
    table[group]![param] = { n: values.length, q, source };
  }
}

// Numbers no table holds, given as quantiles by their published fractions.
/** Hart+2016 (arXiv:1607.01019) table 2, debiased luminosity-limited: share of 1, 2, 3, 4, 5+ arms. */
const ARM_SHARES = [0.05, 0.62, 0.2, 0.06, 0.015, 0.015, 0.015, 0.015];
const armQuantiles = SHAPE_PROBABILITIES.map((p) => {
  let sum = 0;
  const arm = ARM_SHARES.findIndex((share) => (sum += share) >= p - 1e-9);
  return arm < 0 ? ARM_SHARES.length : arm + 1;
});
const spreadOf = (values: number[], n: number, source: string): ShapeDistribution => {
  const q = quantilesOf(values, SHAPE_PROBABILITIES).map((v) => Number(v.toPrecision(3)));
  return { n, q, source };
};
/** The workbench's warp draw, sampled: it is the one home of the survey statistics. */
function warpSpreads(category: GalaxyCategory, n: number): Record<string, ShapeDistribution> {
  const rng = mulberry32(1);
  const warps = Array.from({ length: 20000 }, () => randomWarp(rng, category));
  const angles = warps.map((warp) => warpDegrees(warp.warpStrength!));
  // The survey's twist leads the rotation; which way that is differs from galaxy to galaxy.
  const twists = warps.map((warp, i) => radToDeg(warp.warpTwist!) * (i % 2 ? 1 : -1));
  return {
    'disc.warp.angle': spreadOf(angles, n, 'warp'),
    'disc.warp.twist': spreadOf(twists, n, 'warp'),
  };
}

const SPIRALS = ['Sa', 'Sb', 'Sc'] as const;
const light = readMeasuredLight(process.argv[2] ?? rawDataPath('galaxy-dust.dir'));
const known = (values: (number | null)[]): number[] => values.filter((v) => v !== null);
// The dust shows no trend with type or colour, so every spiral draws from one sample.
const dust = known(light.map((galaxy) => galaxy.meanAv));
for (const group of SPIRALS) {
  const own = light.filter((galaxy) => galaxy.group === group);
  // Two Sa have a measured colour: they are read with the Sb.
  const near = group === 'Sa' ? light.filter((galaxy) => galaxy.group !== 'Sc') : own;
  const colours = known(near.map((galaxy) => galaxy.gr));
  const young = own.map((galaxy) => 100 * galaxy.youngShare);
  Object.assign(table[group]!, {
    'arms.count': { n: 17957, q: armQuantiles, shares: ARM_SHARES, source: 'hart' },
    ...warpSpreads('spiral', 540),
    'disc.youngShare': spreadOf(young, young.length, 'cosmomap'),
    'disc.gr': spreadOf(colours, colours.length, 'cosmomap'),
    'dust.meanAv': spreadOf(dust, dust.length, 'cosmomap'),
  });
}
Object.assign(table.S0!, warpSpreads('lenticular', 38));

const header = (what: string): string =>
  `/** ${what} Written by \`tools/galaxy-shapes/buildShapeDistributions.ts\`; do not edit. */\n`;
writeFileSync(
  OUT,
  `import type { ShapeDistribution } from '../@types/ShapeDistribution';
import type { ShapeGroup } from '../@types/ShapeGroup';
import type { ShapeValueName } from '../@types/ShapeValueName';

${header('Measured spread of each shape param per galaxy group, in its own unit.')}export const SHAPE_DISTRIBUTIONS: Readonly<
  Record<ShapeGroup, Partial<Record<ShapeValueName, ShapeDistribution>>>
> = ${JSON.stringify(table)};
`,
);

const PAIRS: readonly (readonly [ShapeValueName, ShapeValueName])[] = [
  ['radiusKpc', 'disc.scaleLength'],
  ['radiusKpc', 'bulge.radius'],
  ['radiusKpc', 'bar.length'],
  ['disc.scaleLength', 'disc.height'],
  ['bulge.radius', 'arms.pitch'],
];
const correlations: Record<string, Record<string, number>> = {};
for (const group of GROUPS) {
  correlations[group] = {};
  for (const [a, b] of PAIRS) {
    const both = [...s4g.values()]
      .filter((g) => g.group === group && Number.isFinite(g.values[a]! + g.values[b]!))
      .map((g) => [g.values[a]!, g.values[b]!] as const);
    if (both.length >= MIN_N) {
      correlations[group]![`${a}:${b}`] = Number(rankCorrelation(both).toFixed(2));
    }
    console.log(group, `${a}:${b}`, both.length, correlations[group]![`${a}:${b}`]);
  }
}
// Too few per type for their own: one for all spirals.
const coloured = light.flatMap(({ youngShare, gr }) =>
  gr === null ? [] : [[youngShare, gr] as const],
);
for (const group of SPIRALS) {
  correlations[group]!['disc.youngShare:disc.gr'] = Number(rankCorrelation(coloured).toFixed(2));
}
writeFileSync(
  CORRELATIONS_OUT,
  `import type { ShapeGroup } from '../@types/ShapeGroup';

${header('Rank correlations between shape params within each group, keyed `a:b`.')}export const SHAPE_CORRELATIONS: Readonly<Record<ShapeGroup, Readonly<Record<string, number>>>> =
  ${JSON.stringify(correlations)};
`,
);

const probe = [1, 8, 15];
for (const group of GROUPS) {
  for (const [param, d] of Object.entries(table[group]!) as [
    string,
    { n: number; q: number[] },
  ][]) {
    console.log(group, param, d.n, probe.map((i) => d.q[i]).join(' / '));
  }
}
const pooled = new Map<string, number[]>();
for (const [at, { values }] of samples) {
  const param = splitAt(at)[1];
  pooled.set(param, [...(pooled.get(param) ?? []), ...values]);
}
for (const [param, values] of pooled) {
  console.log('ALL', param, values.length, quantilesOf(values, [0.005, 0.5, 0.995]));
}
