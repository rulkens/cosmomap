import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import { degToRad } from '../../../../src/utils/math/degToRad';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { armPitchOf } from '../armPitchOf';
import { withCurves } from './withCurves';

/** Degrees: a flatter arm is a ring, and a ring has no inner end to wind from. */
const LEAST = 3;
const MOST = 80;

/**
 * `galaxy` with its arms wound to a pitch of `degrees`: each arm's angles are scaled about its
 * inner end, so it keeps its bends. A spur turns by what its parent turns at the spur's root, which
 * a later write can take back exactly.
 */
export function withArmPitch(galaxy: Galaxy, degrees: number): Galaxy {
  const now = armPitchOf(galaxy.arms);
  if (now === null) return galaxy;
  const to = Math.min(MOST, Math.max(LEAST, degrees));
  const scale = Math.tan(degToRad(now)) / Math.tan(degToRad(to));
  if (Math.abs(scale - 1) < 1e-9) return galaxy;

  return withCurves(galaxy, (curves) => {
    const turned = new Map<string, GalaxyArmCurve>();
    const turnSpurs = (parent: GalaxyArmCurve, turnAt: (angle: number) => number): void => {
      for (const spur of curves) {
        if (spur.kind === 'arm' || spur.parent !== parent.id || turned.has(spur.id)) continue;
        const root = spur.nodes[0]!;
        const near = parent.nodes.reduce((best, node) =>
          Math.abs(node.radius - root.radius) < Math.abs(best.radius - root.radius) ? node : best,
        );
        // The spur's angles may be whole turns away from its parent's.
        const laps = 2 * Math.PI * Math.round((near.angle - root.angle) / (2 * Math.PI));
        const turn = turnAt(root.angle + laps);
        turned.set(spur.id, {
          ...spur,
          nodes: spur.nodes.map((node) => ({ ...node, angle: node.angle + turn })),
        });
        turnSpurs(spur, () => turn);
      }
    };
    for (const arm of curves) {
      if (arm.kind !== 'arm') continue;
      const [first, last] = [arm.nodes[0]!, arm.nodes.at(-1)!];
      const pivot = (first.radius <= last.radius ? first : last).angle;
      const turnAt = (angle: number): number => (angle - pivot) * (scale - 1);
      turned.set(arm.id, {
        ...arm,
        nodes: arm.nodes.map((node) => ({ ...node, angle: node.angle + turnAt(node.angle) })),
      });
      turnSpurs(arm, turnAt);
    }
    return curves.map((curve) => turned.get(curve.id) ?? curve);
  });
}
