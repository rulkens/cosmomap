import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { degToRad } from '../../../../../../utils/math/degToRad';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { uniformBetween } from '../arms/uniformBetween';

/** A short tick off an arm at `node`, straight out and ahead at a wide angle from its course. */
export function featherSpur(
  random: () => number,
  node: GalaxyCurveNode,
  hand: number,
): GalaxyCurveNode[] {
  const { feathers } = INVENTED_ARMS;
  const tilt = degToRad(uniformBetween(random, ...feathers.angle));
  const long = uniformBetween(random, ...feathers.length);
  return [0, 0.5, 1].map((part) => ({
    angle: node.angle + (hand * part * long * Math.cos(tilt)) / node.radius,
    radius: node.radius + part * long * Math.sin(tilt),
    width: feathers.width,
    contrast: 1,
  }));
}
