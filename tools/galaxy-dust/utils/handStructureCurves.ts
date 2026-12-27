import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import type { StructureCurve } from '../../galaxy-renderer/@types/structure/StructureCurve';
import { parseGalaxyAnnotation } from '../../utils/galaxyStructure/parseGalaxyAnnotation';
import { indexedCurves } from '../../../src/utils/galaxy/structure/curves/indexedCurves';
import { nearestCurveIndex } from './nearestCurveIndex';

/**
 * The by-eye curves of `dust-<id>`, radii times `scale`; [] when nobody drew any. The spur passes
 * live in `spurs/`, a second file that repeats the arms, so only its spurs are taken from it,
 * each re-attached to the nearest arm here. A galaxy with arms in that file alone takes all of it.
 */
export function handStructureCurves(dir: string, id: string, scale: number): StructureCurve[] {
  const read = (path: string): readonly GalaxyCurve[] =>
    existsSync(path)
      ? indexedCurves(parseGalaxyAnnotation(readFileSync(path, 'utf8')).arms ?? [])
      : [];
  const main = read(join(dir, `dust-${id}.json`));
  const extra = read(join(dir, 'spurs', `dust-${id}.json`));
  const drawn = main.some((c) => c.kind === 'arm')
    ? main
    : [...extra.filter((c) => c.kind === 'arm'), ...main];
  const spurs = extra.filter((c) => c.kind === 'spur');
  const arms = drawn.filter((c) => c.kind === 'arm');
  const rest = [...drawn.filter((c) => c.kind !== 'arm'), ...spurs];
  return [...arms, ...rest].map((curve) => ({
    kind: curve.kind,
    parent:
      curve.kind === 'spur' && arms.length > 0 ? nearestCurveIndex(arms, curve.nodes[0]!) : null,
    significance: curve.significance,
    origin: 'hand',
    nodes: curve.nodes.map(({ angle, radius, width, contrast }) => ({
      angle,
      radius: radius * scale,
      width: width * scale,
      contrast,
    })),
  }));
}
