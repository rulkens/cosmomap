import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { closestOnCurve } from '../../../src/utils/galaxy/structure/curves/nodes/closestOnCurve';

/** Screen px from the line, and from a point that then wins. */
const LINE_REACH = 6;
const POINT_REACH = 10;

/**
 * Where a press at `to` would add a point to a picked line, as `insertNode` takes it; null off the
 * line or on one of its points. `px` is drawing units per screen px; `shifts` are the x offsets
 * the line is repeated at.
 */
export function ghostOnCurve(
  nodes: readonly GalaxyCurveNode[],
  to: readonly [number, number],
  place: (node: GalaxyCurveNode) => readonly [number, number],
  px = 1,
  shifts: readonly number[] = [0],
): { at: number; shift: number } | null {
  const [x, y] = to;
  let best = { at: 0, distance: Infinity, shift: 0 };
  for (const shift of shifts) {
    const hit = closestOnCurve(nodes, [x - shift, y], place);
    if (hit && hit.distance < best.distance) best = { ...hit, shift };
  }
  if (best.distance > LINE_REACH * px) return null;
  const taken = nodes.some((node) => {
    const [nx, ny] = place(node);
    return Math.hypot(nx + best.shift - x, ny - y) < POINT_REACH * px;
  });
  return taken ? null : { at: best.at, shift: best.shift };
}
