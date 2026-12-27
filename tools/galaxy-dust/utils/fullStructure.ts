import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyOutline } from '../../../src/@types/galaxy/GalaxyOutline';
import { indexedCurves } from '../../../src/utils/galaxy/structure/curves/indexedCurves';
import type { StructureCurve } from '../../galaxy-renderer/@types/structure/StructureCurve';
import { parseGalaxyAnnotation } from '../../utils/galaxyStructure/parseGalaxyAnnotation';

/**
 * The owner's finished `full-<id>` in radii of the outer radius, or null. Finished without arms
 * means they accepted the tracer's, `<galaxyDir>/full/trace.json`.
 */
export function fullStructure(
  dir: string,
  galaxyDir: string,
  id: string,
): {
  curves: StructureCurve[];
  centre: readonly GalaxyOutline[] | undefined;
  from: string;
} | null {
  const path = join(dir, `full-${id}.json`);
  if (!existsSync(path)) return null;
  const { arms, centre, done } = parseGalaxyAnnotation(readFileSync(path, 'utf8'));
  if (!done) return null;
  const accepted = arms === undefined;
  const drawn: readonly StructureCurve[] = accepted
    ? JSON.parse(readFileSync(join(galaxyDir, 'full', 'trace.json'), 'utf8')).curves
    : indexedCurves(arms).map((curve) => ({ ...curve, origin: 'hand' }));
  const curves = drawn.map(({ kind, parent, significance, origin, nodes }) => ({
    kind,
    parent,
    significance,
    origin,
    nodes: nodes.map(({ angle, radius, width, contrast }) => ({ angle, radius, width, contrast })),
  }));
  const from = accepted
    ? `the tracer's arms, accepted in full-${id}`
    : `hand annotation full-${id}`;
  return { curves, centre, from };
}
