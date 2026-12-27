import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';

/** A drawn curve's length, in R. */
export function runOf(nodes: readonly GalaxyCurveNode[]): number {
  let total = 0;
  for (let i = 1; i < nodes.length; i++) {
    const [a, b] = [nodes[i - 1]!, nodes[i]!];
    total += Math.hypot(b.radius - a.radius, (b.angle - a.angle) * a.radius);
  }
  return total;
}
