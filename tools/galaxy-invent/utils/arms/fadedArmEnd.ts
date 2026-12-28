import { DRAWN_ARMS_MOST_REACH } from '../../../../src/layers/milkyWay/field/drawnArms/data/drawnArms.constants';
import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';

/**
 * The curve with its outer end continued along its last fifth's spiral by `share` of its length,
 * the contrast falling to nothing: where a tracer stops, a measured arm is still alight.
 */
export function fadedArmEnd(curve: GalaxyArmCurve, share: number): GalaxyArmCurve {
  const inward = curve.nodes.at(-1)!.radius < curve.nodes[0]!.radius;
  const nodes = inward ? [...curve.nodes].reverse() : [...curve.nodes];
  const along = [0];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1]!;
    const b = nodes[i]!;
    along.push(
      along[i - 1]! +
        Math.hypot(
          b.radius * Math.cos(b.angle) - a.radius * Math.cos(a.angle),
          b.radius * Math.sin(b.angle) - a.radius * Math.sin(a.angle),
        ),
    );
  }
  const length = along.at(-1)!;
  const from = Math.max(0, along.filter((s) => s <= 0.8 * length).length - 1);
  const last = nodes.at(-1)!;
  const span = length - along[from]!;
  if (span <= 0) return curve;
  const turn = (last.angle - nodes[from]!.angle) / span;
  // An arm that turns back inwards carries on round its ring.
  const climb = Math.max(0, Math.log(last.radius / nodes[from]!.radius) / span);
  // Past the disc's farthest reach an arm would draw as a thin arc on the sky.
  const reach = Math.min(share * length, Math.log(DRAWN_ARMS_MOST_REACH / last.radius) / climb);
  if (!(reach > 0)) return curve;
  const past = [0.5, 1].map((part) => ({
    angle: last.angle + turn * part * reach,
    radius: last.radius * Math.exp(climb * part * reach),
    width: last.width,
    contrast: last.contrast * (1 - part),
  }));
  const faded = [...nodes, ...past];
  return { ...curve, nodes: inward ? faded.reverse() : faded };
}
