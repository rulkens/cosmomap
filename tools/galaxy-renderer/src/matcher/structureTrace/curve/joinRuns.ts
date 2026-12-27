import type { TracedRun } from '../../../../@types/matcher/TracedRun';
import { gridToDisc } from '../grid/gridToDisc';
import { TRACE_COLUMNS, TRACE_JOIN_DISTANCE, TRACE_JOIN_TURN } from '../structureTrace.constants';

/** Heading in the disc plane over the last few points up to index `to`. */
function heading(run: TracedRun, to: number): number {
  const [ax, ay] = gridToDisc(run.points[Math.max(0, to - 3)]!);
  const [bx, by] = gridToDisc(run.points[Math.min(run.points.length - 1, Math.max(3, to))]!);
  return Math.atan2(by - ay, bx - ax);
}

/** `outer` continues `inner`: it starts where `inner` ends and keeps its heading. */
function continues(inner: TracedRun, outer: TracedRun): boolean {
  const [ax, ay] = gridToDisc(inner.points[inner.points.length - 1]!);
  const [bx, by] = gridToDisc(outer.points[0]!);
  if (Math.hypot(ax - bx, ay - by) > TRACE_JOIN_DISTANCE) return false;
  const turn = heading(outer, 0) - heading(inner, inner.points.length - 1);
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < TRACE_JOIN_TURN;
}

/** One arm cut in two by a faint stretch or by another candidate becomes one curve again. */
export function joinRuns(runs: readonly TracedRun[]): TracedRun[] {
  const out: (TracedRun | null)[] = [...runs];
  const moved = runs.map((_, i) => i);
  for (let merged = true; merged; ) {
    merged = false;
    out.forEach((inner, i) =>
      out.forEach((outer, j) => {
        if (merged || i === j || !inner || !outer || !continues(inner, outer)) return;
        const end = inner.points[inner.points.length - 1]!;
        const turns = Math.round((end.column - outer.points[0]!.column) / TRACE_COLUMNS);
        const tail = outer.points
          .map(({ column, row }) => ({ column: column + turns * TRACE_COLUMNS, row }))
          .filter((p) => p.column > end.column);
        const count = inner.points.length + tail.length;
        const [keep, drop] = i < j ? [i, j] : [j, i];
        out[keep] = {
          points: [...inner.points, ...tail],
          probability:
            (inner.probability * inner.points.length + outer.probability * tail.length) / count,
          parent: null,
        };
        out[drop] = null;
        moved.forEach((to, k) => to === drop && (moved[k] = keep));
        merged = true;
      }),
    );
  }
  const index = out.map((_, i) => out.slice(0, i).filter(Boolean).length);
  return out.flatMap((run, i) => {
    if (!run) return [];
    const to = run.parent === null ? null : moved[run.parent]!;
    return [{ ...run, parent: to === null || to === i ? null : index[to]! }];
  });
}
