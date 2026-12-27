import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { spiralCurve } from '../arms/spiralCurve';
import { uniformBetween } from '../arms/uniformBetween';

/** A branch off an arm at `node`: it opens from the arm's pitch and runs a while. */
export function branchSpur({
  random,
  node,
  pitch,
  hand,
  inwards,
}: {
  random: () => number;
  node: GalaxyCurveNode;
  /** The arm's, degrees. */
  pitch: number;
  hand: number;
  inwards: boolean;
}): GalaxyCurveNode[] {
  const { opening, length, end } = INVENTED_ARMS;
  return spiralCurve({
    random,
    radius: node.radius,
    angle: node.angle,
    pitch: pitch + uniformBetween(random, opening.least, opening.most),
    hand,
    width: 0.8,
    contrast: 1,
    end: inwards ? 0.08 : end.most,
    length: uniformBetween(random, length.least, length.most),
    outward: !inwards,
  });
}
