import type { GalaxyArmCurve } from '../../../../../../@types/galaxy/GalaxyArmCurve';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';
import { armPitchOf } from '../../armPitchOf';

/** A drawn arm's pitch, degrees, and the way it winds outwards, as `spiralCurve` takes it. */
export function armWindingOf(arm: GalaxyArmCurve): { pitch: number; hand: number } {
  const [first, last] = [arm.nodes[0]!, arm.nodes.at(-1)!];
  return {
    pitch: armPitchOf([arm]) ?? INVENTED_ARMS.pitch.Sb,
    hand: Math.sign((last.angle - first.angle) * (last.radius - first.radius)) || 1,
  };
}
