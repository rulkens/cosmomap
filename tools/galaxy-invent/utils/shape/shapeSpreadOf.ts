import type { ShapeDistribution } from '../../@types/ShapeDistribution';
import type { ShapeGroup } from '../../@types/ShapeGroup';
import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { SHAPE_DISTRIBUTIONS } from '../../data/shapeDistributions.constants';

/** Groups with too few galaxies for a value borrow it from the nearest measured one. */
const STAND_IN: Readonly<Record<ShapeGroup, ShapeGroup>> = {
  E: 'S0',
  S0: 'Sb',
  Sa: 'Sb',
  Sb: 'Sc',
  Sc: 'Sb',
  Irr: 'Sc',
};

/** Lengths that grow with the galaxy, so a borrowed one is rescaled to the borrower's size. */
const LENGTHS: ReadonlySet<ShapeValueName> = new Set([
  'disc.scaleLength',
  'disc.height',
  'bulge.radius',
  'bar.length',
]);

/** The spread a value is drawn from; what a slider SHOWS never borrows. */
export function shapeSpreadOf(group: ShapeGroup, name: ShapeValueName): ShapeDistribution {
  const groups = [group, STAND_IN[group], 'Sb', 'S0', 'E'] as const;
  const from = groups.find((at) => SHAPE_DISTRIBUTIONS[at][name])!;
  const spread = SHAPE_DISTRIBUTIONS[from][name]!;
  if (from === group || !LENGTHS.has(name)) return spread;
  const size = (at: ShapeGroup): number => SHAPE_DISTRIBUTIONS[at].radiusKpc!.q[8]!;
  return { ...spread, q: spread.q.map((value) => (value * size(group)) / size(from)) };
}
