import type { GalaxyArmCurve } from '../../../../../../@types/galaxy/GalaxyArmCurve';
import { sampleCurve } from '../../../../../../utils/galaxy/structure/curves/nodes/sampleCurve';
import type { RedrawPoint } from '../@types/RedrawPoint';
import { REDRAW_SAME, REDRAW_STEP } from '../data/redraw.constants';

const pointsOf = ({ nodes }: GalaxyArmCurve): RedrawPoint[] =>
  sampleCurve(nodes, REDRAW_STEP).map(({ angle, radius, width, contrast }) => ({
    x: radius * Math.cos(angle),
    z: radius * Math.sin(angle),
    width,
    contrast,
  }));

/** A curve's samples and the box they are in, widened by how near counts as on it. */
function lineOf(curve: GalaxyArmCurve) {
  const points = pointsOf(curve);
  const xs = points.map((p) => p.x);
  const zs = points.map((p) => p.z);
  const reach = REDRAW_SAME.place;
  return {
    curve,
    points,
    left: Math.min(...xs) - reach,
    right: Math.max(...xs) + reach,
    top: Math.min(...zs) - reach,
    bottom: Math.max(...zs) + reach,
  };
}

/** Whether `p` lies on one of `lines`, as wide and as strong as there. */
function liesOn(p: RedrawPoint, lines: readonly ReturnType<typeof lineOf>[]): boolean {
  return lines.some(
    ({ points, left, right, top, bottom }) =>
      p.x >= left &&
      p.x <= right &&
      p.z >= top &&
      p.z <= bottom &&
      points.some((a, i) => {
        const b = points[i + 1] ?? a;
        const [ex, ez] = [b.x - a.x, b.z - a.z];
        const length = ex * ex + ez * ez;
        const t =
          length && Math.min(1, Math.max(0, ((p.x - a.x) * ex + (p.z - a.z) * ez) / length));
        return (
          Math.hypot(p.x - a.x - t * ex, p.z - a.z - t * ez) < REDRAW_SAME.place &&
          Math.abs(p.width - a.width - t * (b.width - a.width)) < REDRAW_SAME.width &&
          Math.abs(p.contrast - a.contrast - t * (b.contrast - a.contrast)) < REDRAW_SAME.contrast
        );
      }),
  );
}

const sameNodes = (a: GalaxyArmCurve, b: GalaxyArmCurve): boolean =>
  a.id === b.id &&
  a.nodes.length === b.nodes.length &&
  a.nodes.every((node, i) => {
    const other = b.nodes[i]!;
    return (
      node.angle === other.angle &&
      node.radius === other.radius &&
      node.width === other.width &&
      node.contrast === other.contrast
    );
  });

/**
 * The runs of either list's curves that the other does not have: the old places and the new ones of
 * whatever an edit added, moved, reshaped or removed. Compared as shapes, so a cut or a renamed
 * curve is no change.
 */
export function changedStretches(
  from: readonly GalaxyArmCurve[],
  to: readonly GalaxyArmCurve[],
): RedrawPoint[][] {
  // Asked on every step of a drag, where all curves but one are as they were.
  const kept = new Set(from.filter((a) => to.some((b) => sameNodes(a, b))).map((c) => c.id));
  if (kept.size === from.length && from.length === to.length) return [];
  const [was, is] = [from.map(lineOf), to.map(lineOf)];
  const missing = (lines: typeof was, others: typeof was) =>
    lines.flatMap(({ curve, points }) => {
      if (kept.has(curve.id)) return [];
      const runs: RedrawPoint[][] = [];
      let open = false;
      for (const point of points) {
        const gone = !liesOn(point, others);
        if (gone && !open) runs.push([]);
        if (gone) runs.at(-1)!.push(point);
        open = gone;
      }
      return runs;
    });
  return [...missing(was, is), ...missing(is, was)];
}
