import type { CrestPoint } from '../../../../@types/matcher/CrestPoint';
import { ARM_JOIN_COSINE, ARM_JOIN_REACH, ARM_LOW } from '../learnedTrace.constants';

/** Chain pieces whose ends face each other across a break, nearest pair first. */
export function joinCrests(crests: readonly CrestPoint[][], width: number): CrestPoint[][] {
  // The end of a piece read in a given direction, with its outward heading.
  const end = (points: readonly CrestPoint[]) => {
    const a = points[Math.max(points.length - 8, 0)]!;
    const b = points.at(-1)!;
    const length = Math.hypot(b.x - a.x, b.y - a.y) + 1e-9;
    return { x: b.x, y: b.y, tx: (b.x - a.x) / length, ty: (b.y - a.y) / length };
  };
  let pieces = [...crests];
  for (;;) {
    let best: { gap: number; i: number; j: number; a: CrestPoint[]; b: CrestPoint[] } | undefined;
    let shift = 0;
    for (let i = 0; i < pieces.length; i++)
      for (let j = i + 1; j < pieces.length; j++)
        for (const a of [[...pieces[i]!].reverse(), pieces[i]!])
          for (const b of [[...pieces[j]!].reverse(), pieces[j]!]) {
            const from = end(a);
            const to = end(b);
            for (const turn of [-width, 0, width]) {
              const dx = to.x + turn - from.x;
              const dy = to.y - from.y;
              const gap = Math.hypot(dx, dy);
              if (gap > ARM_JOIN_REACH || gap < 1e-6 || (best && gap >= best.gap)) continue;
              if ((from.tx * dx + from.ty * dy) / gap <= ARM_JOIN_COSINE) continue;
              if (-(to.tx * dx + to.ty * dy) / gap <= ARM_JOIN_COSINE) continue;
              best = { gap, i, j, a, b: [...b].reverse() };
              shift = turn;
            }
          }
    if (!best) return pieces;
    const { a, i, j, gap } = best;
    const b = best.b.map((p) => ({ ...p, x: p.x + shift }));
    const last = a.at(-1)!;
    const first = b[0]!;
    const steps = Math.floor(gap);
    const bridge = Array.from({ length: steps }, (_, k) => {
      const t = (k + 1) / (steps + 1);
      return {
        x: last.x + (first.x - last.x) * t,
        y: last.y + (first.y - last.y) * t,
        strength: ARM_LOW,
      };
    });
    pieces = [...pieces.filter((_, m) => m !== i && m !== j), [...a, ...bridge, ...b]];
  }
}
