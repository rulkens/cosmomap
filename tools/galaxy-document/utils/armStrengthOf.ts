import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';

/** Mean crest contrast over every node of the arms (1 = twice the ring's mean); null without arms. */
export function armStrengthOf(curves: readonly GalaxyArmCurve[]): number | null {
  const nodes = curves.flatMap((curve) => (curve.kind === 'arm' ? curve.nodes : []));
  if (nodes.length === 0) return null;
  return nodes.reduce((sum, node) => sum + node.contrast, 0) / nodes.length;
}
