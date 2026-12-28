import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';

/** Mean width over every node of the arms, share of the outer radius; null without arms. */
export function armWidthOf(curves: readonly GalaxyArmCurve[]): number | null {
  const nodes = curves.flatMap((curve) => (curve.kind === 'arm' ? curve.nodes : []));
  if (nodes.length === 0) return null;
  return nodes.reduce((sum, node) => sum + node.width, 0) / nodes.length;
}
