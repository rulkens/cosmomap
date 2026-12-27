import type { GalaxyCurve } from '../../../../../../src/@types/galaxy/GalaxyCurve';
import type { TraceProposal } from '../../../../@types/matcher/TraceProposal';
import { TRACE_NODE_COLUMNS, TRACE_ROWS, TRACE_STEP } from '../structureTrace.constants';

/** A linked arm curve resampled to the tracer's node spacing, or null if too short to judge. */
export function linkedProposal(curve: GalaxyCurve, sense: 1 | -1): TraceProposal | null {
  let points = curve.nodes.map((node) => [
    (sense * node.angle) / TRACE_STEP,
    Math.log(node.radius) / TRACE_STEP + TRACE_ROWS - 1,
  ]);
  if (points.at(-1)![0]! < points[0]![0]!) points = points.reverse();
  // Where a curve doubles back, the columns are held until it moves on.
  let furthest = points[0]![0]!;
  const forward = points.map(([x, y]) => [(furthest = Math.max(furthest, x!)), y!] as const);
  const columns: number[] = [];
  const rows: number[] = [];
  let at = 0;
  for (let column = forward[0]![0]; column <= forward.at(-1)![0]; column += TRACE_NODE_COLUMNS) {
    while (at < forward.length - 2 && forward[at + 1]![0] < column) at++;
    const [x0, y0] = forward[at]!;
    const [x1, y1] = forward[at + 1]!;
    const t = Math.max(0, Math.min(1, (column - x0) / (x1 - x0 || 1)));
    columns.push(column);
    rows.push(Math.max(0, Math.min(TRACE_ROWS - 1, y0 + (y1 - y0) * t)));
  }
  return columns.length >= 3
    ? { source: 'linked', columns, rows, significance: curve.significance }
    : null;
}
