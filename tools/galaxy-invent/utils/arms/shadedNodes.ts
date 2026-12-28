import type { GalaxyCurveNode } from '../../../../src/@types/galaxy/GalaxyCurveNode';
import { DRAWN_ARMS_USUAL_CONTRAST } from '../../../../src/layers/milkyWay/document/data/usualArmContrast.constants';
import { INVENTED_ARMS } from '../../data/inventedArms.constants';

/** A drawn curve's contrast at `strength` times the usual arm's, faint at both ends. */
export function shadedNodes(
  nodes: readonly GalaxyCurveNode[],
  curveKind: 'arm' | 'spur',
  strength: number,
): GalaxyCurveNode[] {
  const { boldTo } = INVENTED_ARMS;
  /** A strength above the usual arm's stands only inside `boldTo`. */
  const heldAt = (of: number, radius: number) => {
    const held = Math.min(1, Math.max(0, (radius - boldTo.from) / (boldTo.to - boldTo.from)));
    return of - Math.max(0, of - 1) * held;
  };
  // Faint at both ends: an arm comes out of the disc and goes back into it.
  return nodes.map((node, i) => ({
    ...node,
    contrast:
      node.contrast *
      // No branch or piece above the usual arm.
      heldAt(curveKind === 'arm' ? strength : Math.min(1, strength), node.radius) *
      DRAWN_ARMS_USUAL_CONTRAST *
      Math.min(1, 0.4 + (0.6 * i) / 2) *
      Math.min(1, 0.45 + (0.55 * (nodes.length - 1 - i)) / 2),
  }));
}
