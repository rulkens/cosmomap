import type { GalaxyCurve } from '../../../../../../src/@types/galaxy/GalaxyCurve';
import type { GalaxyCurveNode } from '../../../../../../src/@types/galaxy/GalaxyCurveNode';

/** A spur with node 0 on the arm either of its ends reaches, or unchanged without one. */
export function attachSpur(
  spur: readonly GalaxyCurveNode[],
  curves: readonly GalaxyCurve[],
): { parent: number | null; nodes: readonly GalaxyCurveNode[] } {
  const x = (n: GalaxyCurveNode): number => n.radius * Math.cos(n.angle);
  const y = (n: GalaxyCurveNode): number => n.radius * Math.sin(n.angle);
  let best: { distance: number; parent: number; end: number; joint: GalaxyCurveNode } | undefined;
  curves.forEach((arm, parent) => {
    if (arm.kind !== 'arm') return;
    for (const end of [0, spur.length - 1]) {
      const tip = spur[end]!;
      let joint = arm.nodes[0]!;
      let distance = Infinity;
      for (const node of arm.nodes) {
        const d = Math.hypot(x(node) - x(tip), y(node) - y(tip));
        if (d < distance) [joint, distance] = [node, d];
      }
      if (distance < Math.max(0.04, 0.8 * joint.width) && (!best || distance < best.distance))
        best = { distance, parent, end, joint };
    }
  });
  if (!best) return { parent: null, nodes: spur };
  const nodes = best.end === 0 ? [...spur] : [...spur].reverse();
  const first = nodes[0]!;
  const turns = Math.round((first.angle - best.joint.angle) / (2 * Math.PI));
  return {
    parent: best.parent,
    nodes: [
      { ...best.joint, angle: best.joint.angle + 2 * Math.PI * turns, width: first.width },
      ...nodes,
    ],
  };
}
