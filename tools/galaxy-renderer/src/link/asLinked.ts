import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../../src/@types/galaxy/GalaxyCurveNode';
import { wireNumber } from './wireNumber';

/** Where a point lies, as far as a link tells places apart. */
const placeKey = (n: GalaxyCurveNode): string => `${wireNumber(n.angle)} ${wireNumber(n.radius)}`;

const same = (mine: number, sent: number) => (wireNumber(mine) === wireNumber(sent) ? mine : sent);

/**
 * A point as a link opened cold gives it back, over a galaxy that has `curves`: four decimals, but
 * one lying where a point already is takes that very place and whatever it did not change. The one
 * rule for writing an edit and for reading a link, so both hold the same numbers: the generator
 * picks other patches for a difference in the fifth decimal.
 */
export function asLinked(
  curves: readonly GalaxyArmCurve[],
): (node: GalaxyCurveNode) => GalaxyCurveNode {
  const known = new Map(curves.flatMap(({ nodes }) => nodes.map((n) => [placeKey(n), n])));
  return (node) => {
    const own = known.get(placeKey(node));
    const sent = {
      angle: wireNumber(node.angle),
      radius: wireNumber(node.radius),
      width: wireNumber(node.width),
      contrast: wireNumber(node.contrast),
    };
    return own
      ? { ...own, width: same(own.width, sent.width), contrast: same(own.contrast, sent.contrast) }
      : sent;
  };
}
