import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';

/** Each node's distance along its curve from node 0, measured in (ln radius, angle). */
export function curveArcLengths(nodes: readonly GalaxyCurveNode[]): number[] {
  const along = [0];
  for (let i = 1; i < nodes.length; i++) {
    const [a, b] = [nodes[i - 1]!, nodes[i]!];
    along.push(along[i - 1]! + Math.hypot(Math.log(b.radius / a.radius), b.angle - a.angle));
  }
  return along;
}
