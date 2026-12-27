import type { GalaxyCurve } from '../../../../../../@types/galaxy/GalaxyCurve';
import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { curveFits } from './curveFits';
import { runOf } from './runOf';
import { shadedNodes } from './shadedNodes';

/** Draws tried before a curve is left out; a main arm, which was counted on, gets more. */
const TRIES = 8;
const ARM_TRIES = 60;

/** Adds to `curves` the first of a few draws that fits; false when none does. */
export function appendCurve(
  curves: GalaxyCurve[],
  {
    kind,
    parent,
    strength,
    draw,
    main = false,
  }: {
    kind: 'arm' | 'spur';
    parent: number | null;
    strength: number;
    draw: () => GalaxyCurveNode[];
    /** One of the arms a spiral is counted by: it is held to a least length. */
    main?: boolean;
  },
): boolean {
  const { mostCurves, leastMainLength } = INVENTED_ARMS;
  if (curves.length >= mostCurves) return false;
  const tries = kind === 'arm' ? ARM_TRIES : TRIES;
  for (let attempt = 0; attempt < tries; attempt++) {
    const nodes = draw();
    if (!curveFits(curves, nodes, parent)) continue;
    // Behind a long bar there is no room for the full length.
    if (main && runOf(nodes) < Math.min(leastMainLength, 2 * (0.9 - nodes[0]!.radius))) continue;
    curves.push({ kind, parent, significance: 1, nodes: shadedNodes(nodes, kind, strength) });
    return true;
  }
  return false;
}
