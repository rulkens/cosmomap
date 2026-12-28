import type { GalaxyArmEvidence } from '../../../../@types/matcher/GalaxyArmEvidence';
import { sampleWrapped } from '../../learnedTrace/link/sampleWrapped';
import { ARM_WIDTH_SCALE } from '../../learnedTrace/learnedTrace.constants';
import { evidenceCell } from '../grid/evidenceCell';
import { smooth1d } from '../smooth1d';

/**
 * Width (disc radii) at each node of a curve, from the network's width head, weighted by arm
 * heat so that cells off the crest count for little.
 */
export function networkWidths(
  { width: columns, arm, logWidth }: GalaxyArmEvidence,
  nodes: readonly { readonly angle: number; readonly radius: number }[],
): number[] {
  const weighted = logWidth.map((v, i) => v * arm[i]!);
  const logs = nodes.map(({ angle, radius }) => {
    const { x, y } = evidenceCell(angle, Math.log(radius), columns);
    return sampleWrapped(weighted, columns, x, y) / (sampleWrapped(arm, columns, x, y) + 1e-6);
  });
  return Array.from(smooth1d(logs, 1), (v, n) => Math.exp(v) * ARM_WIDTH_SCALE * nodes[n]!.radius);
}
