import type { Mat3 } from '../../../src/@types/math/Mat3';
import type { Vec4 } from '../../../packages/shared/src/@types/math/Vec4';
import { matrixToQuaternion } from '../../../src/utils/math/matrixToQuaternion';
import { raDecDistToCartesian } from '../../../src/utils/math/raDecDistToCartesian';

/** Unit quaternion, box axes to equatorial: x image right, y image up, z towards the Sun.
 *  `rollDeg` is how far north leans right of image up. */
export function nebulaRotation(raDeg: number, decDeg: number, rollDeg: number): Vec4 {
  const away = raDecDistToCartesian(raDeg, decDeg, 1);
  const north = raDecDistToCartesian(raDeg, decDeg + 90, 1);
  const east = raDecDistToCartesian(raDeg + 90, 0, 1);
  const roll = (rollDeg * Math.PI) / 180;
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  // Seen from inside the sky, east is to the left of north.
  const x = [0, 1, 2].map((i) => s * north[i]! - c * east[i]!);
  const y = [0, 1, 2].map((i) => c * north[i]! + s * east[i]!);
  return matrixToQuaternion([...x, ...y, -away[0], -away[1], -away[2]] as Mat3);
}
