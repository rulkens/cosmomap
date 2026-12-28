import type { TraceProposal } from '../../../../@types/matcher/TraceProposal';
import type { TraceThresholds } from '../../../../@types/matcher/TraceThresholds';
import type { TracedRun } from '../../../../@types/matcher/TracedRun';
import type { TraceRunPoints } from '../../../../@types/matcher/TraceRunPoints';
import { gridToDisc } from '../grid/gridToDisc';
import {
  TRACE_DUPLICATE_DISTANCE,
  TRACE_SPUR_JOIN,
  TRACE_SPUR_MAX_LENGTH,
} from '../structureTrace.constants';

const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);

/** Stretches of `items` where `keep` holds. */
function stretches(count: number, keep: (i: number) => boolean): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    if (!keep(i)) continue;
    if (out.length > 0 && out[out.length - 1]![1] === i) out[out.length - 1]![1] = i + 1;
    else out.push([i, i + 1]);
  }
  return out;
}

/**
 * Keeps the likely stretches of every candidate (above `low`, reaching `high` somewhere), strongest
 * first, cutting away what a stronger one already covers.
 */
export function selectRuns(
  candidates: readonly Pick<TraceProposal, 'columns' | 'rows'>[],
  probabilities: readonly (readonly number[])[],
  { high, low, minLength }: TraceThresholds,
): TracedRun[] {
  const runs: TraceRunPoints[] = candidates.flatMap(({ columns, rows }, c) => {
    const p = probabilities[c]!;
    return stretches(p.length, (i) => p[i]! >= low)
      .filter(([from, to]) => p.slice(from, to).some((v) => v >= high))
      .map(([from, to]) => ({
        points: columns.slice(from, to).map((column, i) => ({ column, row: rows[from + i]! })),
        probability: p.slice(from, to),
      }));
  });
  const weight = (run: TraceRunPoints) => run.probability.reduce((a, b) => a + b, 0);
  runs.sort((a, b) => weight(b) - weight(a));

  const kept: TracedRun[] = [];
  const discs: [number, number][][] = [];
  for (const run of runs) {
    const at = run.points.map(gridToDisc);
    const free = at.map((p) =>
      discs.every((disc) => disc.every((q) => distance(p, q) > TRACE_DUPLICATE_DISTANCE)),
    );
    for (const [from, to] of stretches(at.length, (i) => free[i]!)) {
      if (to - from < 3) continue;
      const part = at.slice(from, to);
      const length = part.slice(1).reduce((sum, p, i) => sum + distance(p, part[i]!), 0);
      if (length < minLength) continue;
      const radius = (p: readonly number[]) => Math.hypot(p[0]!, p[1]!);
      const points = run.points.slice(from, to);
      const outward = radius(part[0]!) <= radius(part[part.length - 1]!);
      if (!outward) points.reverse();
      const inner = outward ? part[0]! : part[part.length - 1]!;
      let parent: number | null = null;
      if (length <= TRACE_SPUR_MAX_LENGTH) {
        let best = TRACE_SPUR_JOIN;
        discs.forEach((disc, i) =>
          disc.forEach((q) => {
            if (kept[i]!.parent === null && distance(inner, q) < best) {
              best = distance(inner, q);
              parent = i;
            }
          }),
        );
      }
      const p = run.probability.slice(from, to);
      kept.push({ points, parent, probability: p.reduce((a, b) => a + b, 0) / p.length });
      discs.push(part);
    }
  }
  return kept;
}
