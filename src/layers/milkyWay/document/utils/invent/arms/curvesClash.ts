import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';

/**
 * Whether two drawn curves cross, or run on top of each other, as arms never do. `from` is the
 * radius about a branch's root within which the two may touch.
 */
export function curvesClash(
  a: readonly GalaxyCurveNode[],
  b: readonly GalaxyCurveNode[],
  from = 0,
): boolean {
  const place = (n: GalaxyCurveNode) => ({
    x: n.radius * Math.cos(n.angle),
    y: n.radius * Math.sin(n.angle),
    width: n.width,
  });
  // Points half way between nodes too: nodes stand further apart than a thin curve is wide.
  const dense = (nodes: readonly GalaxyCurveNode[]) =>
    nodes.map(place).flatMap((p, i, all) => {
      const q = all[i + 1];
      return q ? [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, width: p.width }] : [p];
    });
  const [p, q] = [dense(a), dense(b)];
  const root = a[0] && place(a[0]);
  return p.some((u) => {
    if (root && Math.hypot(u.x - root.x, u.y - root.y) < from) return false;
    return q.some((v) => Math.hypot(u.x - v.x, u.y - v.y) < 0.8 * (u.width + v.width) * 0.5);
  });
}
