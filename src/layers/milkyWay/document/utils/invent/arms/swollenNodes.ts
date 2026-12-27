import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { catmullRom } from '../../../../../../utils/math/catmullRom';
import { normalDraw } from '../../../../field/drawnArms/utils/normalDraw';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { runOf } from './runOf';

/**
 * An arm's nodes with their widths swelling and pinching smoothly by angle
 * (`INVENTED_ARMS.swell`), the arm's mean width by length unchanged.
 */
export function swollenNodes(
  nodes: readonly GalaxyCurveNode[],
  random: () => number,
): GalaxyCurveNode[] {
  const { sd, every, follows, most } = INVENTED_ARMS.swell;
  const turns = nodes.map((node) => Math.abs(node.angle - nodes[0]!.angle) / every);
  // An AR(2) series of unit spread: these are its first step's correlation and its innovation.
  const next = follows[0] / (1 - follows[1]);
  const fresh = Math.sqrt(1 - follows[0] * next - follows[1] * (follows[0] * next + follows[1]));
  const series = [normalDraw(random)];
  series.push(next * series[0]! + Math.sqrt(1 - next ** 2) * normalDraw(random));
  while (series.length < Math.max(...turns) + 4) {
    const [before, last] = [series.at(-2)!, series.at(-1)!];
    series.push(follows[0] * last + follows[1] * before + fresh * normalDraw(random));
  }
  const factors = turns.map((turn) => {
    const k = Math.floor(turn);
    const [p0, p1, p2, p3] = series.slice(k, k + 4) as [number, number, number, number];
    const at = catmullRom(p0, p1, p2, p3, turn - k);
    return Math.exp(sd * Math.max(-most, Math.min(most, at)));
  });
  const swollen = nodes.map((node, i) => ({ ...node, width: node.width * factors[i]! }));
  // Each stretch's width is the mean of its ends'.
  const area = (line: readonly GalaxyCurveNode[]) =>
    line.slice(1).reduce((sum, b, i) => sum + runOf([line[i]!, b]) * (line[i]!.width + b.width), 0);
  const level = area(nodes) / area(swollen);
  return swollen.map((node) => ({ ...node, width: node.width * level }));
}
