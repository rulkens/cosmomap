import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { degToRad } from '../../../../../../utils/math/degToRad';
import { normalDraw } from '../../../../field/drawnArms/utils/normalDraw';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { runOf } from './runOf';

/**
 * A spiral from `radius` at `angle` outwards (or inwards, for `outward` false), its pitch wandering
 * about `pitch` degrees, until it has run `length`, reached radius `end` or turned `mostTurn`.
 * `hand` is the way it winds.
 */
export function spiralCurve({
  random,
  radius,
  angle,
  pitch,
  hand,
  width,
  contrast,
  end,
  length = Infinity,
  outward = true,
}: {
  random: () => number;
  radius: number;
  angle: number;
  pitch: number;
  hand: number;
  /** A multiple of the usual width at each radius. */
  width: number;
  contrast: number;
  end: number;
  length?: number;
  outward?: boolean;
}): GalaxyCurveNode[] {
  const { step, wobble, widthRadii, widths, mostTurn, taper } = INVENTED_ARMS;
  const memory = Math.exp(-step / wobble.memory);
  const widthAt = (r: number): number => {
    const i = widthRadii.findIndex((at) => at >= r);
    if (i === 0) return widths[0];
    if (i < 0) return widths.at(-1)!;
    const part = (r - widthRadii[i - 1]!) / (widthRadii[i]! - widthRadii[i - 1]!);
    return widths[i - 1]! + (widths[i]! - widths[i - 1]!) * part;
  };
  const way = outward ? 1 : -1;
  let drift = normalDraw(random);
  let [r, a, run, turned] = [radius, angle, 0, 0];
  const nodes: GalaxyCurveNode[] = [];
  const push = () =>
    nodes.push({
      angle: a,
      radius: r,
      width: width * widthAt(r),
      contrast,
    });
  push();
  while (run < length && turned < mostTurn && (outward ? r < end : r > end)) {
    drift = memory * drift + Math.sqrt(1 - memory ** 2) * normalDraw(random);
    const slope = Math.tan(degToRad(Math.min(45, Math.max(3, pitch + wobble.degrees * drift))));
    // Near the centre a step is a short arc; far out it is held to one.
    const turn = Math.min(step, 0.12 / r, (length - run) / (r * Math.hypot(1, slope)));
    const next = r * Math.exp(way * slope * turn);
    run += Math.hypot(next - r, turn * r);
    [r, a, turned] = [next, a + way * hand * turn, turned + turn];
    push();
    if (turn < 1e-3) break;
  }
  // Thins out towards its far end rather than stopping broad.
  let along = 0;
  return nodes.map((node, i) => {
    const before = nodes[i - 1];
    if (before) along += runOf([before, node]);
    const past = Math.max(0, along / run - (1 - taper.over)) / taper.over;
    const far = outward ? Math.min(1, past) : 0;
    return { ...node, width: node.width * (1 - (1 - taper.to) * far) };
  });
}
