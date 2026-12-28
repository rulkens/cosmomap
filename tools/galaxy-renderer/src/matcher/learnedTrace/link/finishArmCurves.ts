import type { GalaxyCurve } from '../../../../../../src/@types/galaxy/GalaxyCurve';
import type { GalaxyArmEvidence } from '../../../../@types/matcher/GalaxyArmEvidence';
import { quantileOf } from '../../../../../utils/math/quantileOf';
import {
  ARM_RING_PITCH,
  ARM_RING_TURN,
  ARM_TRIM_CONTRAST,
  ARM_WIDTH_SCALE,
} from '../learnedTrace.constants';

/**
 * Cut curve ends the picture does not show, drop closed rings, and narrow widths to the
 * annotated crest.
 */
export function finishArmCurves(
  curves: readonly GalaxyCurve[],
  { contrast }: GalaxyArmEvidence,
): GalaxyCurve[] {
  // Photos vary far less than dust maps, so the floor follows the map's own spread.
  const floor = ARM_TRIM_CONTRAST * quantileOf(contrast.filter((v) => v !== 0).map(Math.abs), 0.5);
  const finished = curves.map((curve) => {
    const n = curve.nodes.length;
    const good: number[] = [];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let k = -6; k <= 6; k++)
        sum += curve.nodes[Math.min(n - 1, Math.max(0, i + k))]!.contrast;
      if (sum / 13 > floor) good.push(i);
    }
    if (good.length <= 4) return null;
    const nodes = curve.nodes
      .slice(good[0], good.at(-1)! + 1)
      .map((node) => ({ ...node, width: node.width * ARM_WIDTH_SCALE }));
    let turn = 0;
    let low = 0;
    let high = 0;
    for (let i = 1; i < nodes.length; i++) {
      const step = nodes[i]!.angle - nodes[i - 1]!.angle;
      turn += Math.atan2(Math.sin(step), Math.cos(step));
      low = Math.min(low, turn);
      high = Math.max(high, turn);
    }
    const lap = high - low;
    const climb = Math.abs(Math.log(nodes.at(-1)!.radius / nodes[0]!.radius));
    if (lap > ARM_RING_TURN && Math.atan2(climb, lap) < ARM_RING_PITCH) return null;
    return { ...curve, nodes };
  });
  // Dropping a curve moves its successors: parents are re-pointed, or lost with their parent.
  const moved = finished.map((c, i) => (c ? finished.slice(0, i).filter(Boolean).length : null));
  return finished.flatMap((c) =>
    c ? [{ ...c, parent: c.parent === null ? null : moved[c.parent]! }] : [],
  );
}
