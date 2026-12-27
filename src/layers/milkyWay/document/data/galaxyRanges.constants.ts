import type { Galaxy } from '../../@types/galaxy/Galaxy';
import type { RangeRule } from '../@types/RangeRule';
import { between } from '../utils/ranges/between';
import { over } from '../utils/ranges/over';
import { wholeFrom } from '../utils/ranges/wholeFrom';
import { LIGHT_MAP_REACH } from '../../field/lightGuide/data/lightMap.constants';

// A size of 0 is how a galaxy without the part is written, so it is refused only where the part
// is drawn: a shell or a blob divides by its sizes even with no light.
const bulge = (g: Galaxy) => g.bulge.shells.length > 0;
const bar = (g: Galaxy) => g.bar.blobs.length > 0;
const halo = (g: Galaxy) => g.halo.light > 0;

// The upper bounds keep a walk along a curve (`armStretches`, `splineKnots`) finite.
const curve = (list: string): RangeRule<Galaxy>[] => [
  [`${list}[].nodes[].radius`, over(0, 10)],
  [`${list}[].nodes[].angle`, between(-1000, 1000)],
];
const grid = (map: string): RangeRule<Galaxy>[] => [
  [`maps.${map}.grid.columns`, wholeFrom(1)],
  [`maps.${map}.grid.rings`, wholeFrom(2)],
  [`maps.${map}.grid.size`, wholeFrom(2)],
  [`maps.${map}.grid.rMin`, over(0, 0.5)],
];

/** The numbers of a galaxy the models divide by, or walk up to. */
export const GALAXY_RANGES: readonly RangeRule<Galaxy>[] = [
  ['radiusKpc', over(0, 1000)],
  ['disc.height', over(0)],
  ['dust.height', over(0)],
  ['dust.rV', over(0)],
  ['bulge.radius', over(0), bulge],
  ['bulge.flattening', over(0), bulge],
  ['bulge.shells[].sigma', over(0)],
  ['bar.length', over(0), bar],
  ['bar.width', over(0), bar],
  ['bar.height', over(0), bar],
  ['bar.blobs[].along', over(0)],
  ['bar.blobs[].across', over(0)],
  ['bar.blobs[].polar', over(0)],
  ['halo.radius', over(0), halo],
  ['halo.flattening', over(0), halo],
  ...curve('arms'),
  ...curve('maps.curves'),
  ...['dust', 'old', 'young', 'lineLight', 'colour'].flatMap(grid),
  ['maps.regions[].radiusPc', over(0)],
  // The light map's last 0.1 eases out to this: nearer the middle there is nothing to fit.
  ['maps.edge.radius', between(0.5, LIGHT_MAP_REACH)],
];
