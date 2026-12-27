import { describe, expect, it } from 'vitest';

import { mulberry32 } from '../../../../../packages/shared/src/utils/random/mulberry32';
import type { ShapeGroup } from '../../../../../src/layers/milkyWay/document/@types/ShapeGroup';
import type { ShapeValueName } from '../../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { drawGalaxyShape } from '../../../../../tools/galaxy-renderer/src/data/drawGalaxyShape';
import { SHAPE_DISTRIBUTIONS } from '../../../../../src/layers/milkyWay/document/data/shapeDistributions.constants';
import { SHAPE_UNITS } from '../../../../../src/layers/milkyWay/document/data/shapeUnits.constants';
import { shapeRealOf } from '../../../../../src/layers/milkyWay/document/utils/shape/shapeRealOf';
import { rankCorrelation } from '../../../../../tools/galaxy-shapes/utils/rankCorrelation';

const KEYS = {
  radius: 'radiusKpc',
  diskScaleLenFrac: 'disc.scaleLength',
  diskThickness: 'disc.height',
  bulgeSize: 'bulge.radius',
  armWinding: 'arms.pitch',
} as const;

/** Drawn sets, in real units. */
const draws = (type: string, count = 3000): Record<keyof typeof KEYS, number>[] => {
  const rng = mulberry32(11);
  return Array.from({ length: count }, () => {
    const shape = drawGalaxyShape(type, rng).shared;
    const radiusKpc = shape.radius! * SHAPE_UNITS.kpcPerRadius;
    return Object.fromEntries(
      Object.entries(KEYS).map(([key, name]) => [
        key,
        shapeRealOf(name as ShapeValueName, shape[key as keyof typeof KEYS]!, radiusKpc),
      ]),
    ) as Record<keyof typeof KEYS, number>;
  });
};

describe('drawGalaxyShape', () => {
  it('draws each type to its measured quantiles, in real units', () => {
    for (const [type, group] of [
      ['Sb', 'Sb'],
      ['SBc', 'Sc'],
    ] as readonly (readonly [string, ShapeGroup])[]) {
      const sample = draws(type);
      for (const key of ['radius', 'bulgeSize', 'diskScaleLenFrac', 'armWinding'] as const) {
        const { q } = SHAPE_DISTRIBUTIONS[group][KEYS[key]]!;
        // The quantiles at 0.2, 0.5 and 0.8.
        for (const [index, p] of [
          [5, 0.2],
          [8, 0.5],
          [11, 0.8],
        ] as const) {
          const below = sample.filter((shape) => shape[key] < q[index]!).length / sample.length;
          expect(Math.abs(below - p), `${type} ${key} at ${p}`).toBeLessThan(0.06);
        }
      }
    }
  });

  it('keeps the measured links between values', () => {
    const sb = draws('Sb');
    expect(rankCorrelation(sb.map((s) => [s.bulgeSize, s.armWinding]))).toBeLessThan(-0.15);
    expect(rankCorrelation(sb.map((s) => [s.radius, s.diskScaleLenFrac]))).toBeGreaterThan(0.5);
    const sc = draws('Sc');
    expect(rankCorrelation(sc.map((s) => [s.diskScaleLenFrac, s.diskThickness]))).toBeGreaterThan(
      0.5,
    );
  });
});
