import type { CurveNodeTolerance } from '../../../../../@types/galaxy/CurveNodeTolerance';
import type { GalaxyCurveNode } from '../../../../../@types/galaxy/GalaxyCurveNode';
import { curveSegment } from './curveSegment';

const STEPS = 24;

const place = (n: GalaxyCurveNode): [number, number] => [
  n.radius * Math.cos(n.angle),
  n.radius * Math.sin(n.angle),
];

/**
 * Indices of the few nodes of a dense line whose smooth line stays within `tolerance` of all of it:
 * the ends and `keep`, then the worst-served first, then any that turn out spare are dropped.
 */
export function fewestNodes(
  line: readonly GalaxyCurveNode[],
  tolerance: (node: GalaxyCurveNode) => CurveNodeTolerance,
  keep: readonly number[] = [],
): number[] {
  /** The node the points serve worst, and by how many tolerances. */
  const worst = (chosen: readonly number[]): { at: number; error: number } => {
    const points = chosen.map((i) => line[i]!);
    const drawn = chosen.slice(1).map((_, k) => {
      const stretch = curveSegment(points, k);
      return Array.from({ length: STEPS + 1 }, (_, i) => {
        const node = stretch(i / STEPS);
        return { at: place(node), width: node.width, contrast: node.contrast };
      });
    });
    let out = { at: 0, error: 0 };
    let k = 0;
    for (const [i, node] of line.entries()) {
      while (k < drawn.length - 1 && i > chosen[k + 1]!) k++;
      const [x, y] = place(node);
      // Only the stretches around the node's own can be nearest to it.
      let near = { distance: Infinity, width: 0, contrast: 0 };
      for (const stretch of drawn.slice(Math.max(0, k - 1), k + 2)) {
        for (let j = 0; j < STEPS; j++) {
          const from = stretch[j]!;
          const till = stretch[j + 1]!;
          const dx = till.at[0] - from.at[0];
          const dy = till.at[1] - from.at[1];
          const along = ((x - from.at[0]) * dx + (y - from.at[1]) * dy) / (dx * dx + dy * dy || 1);
          const t = Math.max(0, Math.min(1, along));
          const distance = Math.hypot(from.at[0] + t * dx - x, from.at[1] + t * dy - y);
          if (distance < near.distance) {
            near = {
              distance,
              width: from.width + (till.width - from.width) * t,
              contrast: from.contrast + (till.contrast - from.contrast) * t,
            };
          }
        }
      }
      const limit = tolerance(node);
      const error = Math.max(
        near.distance / (limit.place || 1),
        Math.abs(near.width - node.width) / (limit.width || 1),
        Math.abs(near.contrast - node.contrast) / (limit.contrast || 1),
      );
      if (error > out.error && !chosen.includes(i)) out = { at: i, error };
    }
    return out;
  };

  const kept = new Set([0, line.length - 1, ...keep]);
  let chosen = [...kept].sort((a, b) => a - b);
  for (let next = worst(chosen); next.error > 1; next = worst(chosen)) {
    chosen = [...chosen, next.at].sort((a, b) => a - b);
  }
  for (let k = 1; k < chosen.length - 1; ) {
    const fewer = chosen.filter((_, i) => i !== k);
    if (!kept.has(chosen[k]!) && worst(fewer).error <= 1) chosen = fewer;
    else k++;
  }
  return chosen;
}
