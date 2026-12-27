import { warpFromAngle } from '../../../../src/layers/milkyWay/document/utils/shape/warpFromAngle';

/** How far the faint starlight is seen, in disc radii. */
const TIP = 1.4;

/**
 * The warpStrength that puts the faint tip of the stellar disc `degrees` above the plane, seen
 * from the centre, which is how edge-on warp angles are measured. The tip lies past the disc's
 * edge, where `warpRise` runs straight, so a later onset needs a weaker strength.
 */
export function warpFromTipAngle(degrees: number, start: number): number {
  return (warpFromAngle(degrees) * TIP * (1 - start)) / (2 * TIP - start - 1);
}
