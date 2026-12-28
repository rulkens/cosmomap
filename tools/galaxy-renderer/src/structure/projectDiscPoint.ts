import type { GalaxyDescription } from '../../../../src/@types/galaxy/GalaxyDescription';
import { mapWarpHeight } from '../../../../src/layers/milkyWay/field/mapModel/shape/utils/mapWarpHeight';
import type { DiscPoint } from '../../@types/structure/DiscPoint';

/** Screen position in px of a point on the warped disc, or null behind the camera. */
export function projectDiscPoint(
  [x, z]: DiscPoint,
  geometry: GalaxyDescription,
  viewProj: Float32Array,
  width: number,
  height: number,
): readonly [number, number] | null {
  const wx = x * geometry.outerRadius;
  const wz = z * geometry.outerRadius;
  const wy = mapWarpHeight(Math.hypot(wx, wz), Math.atan2(wz, wx), geometry);
  const m = viewProj;
  const w = m[3]! * wx + m[7]! * wy + m[11]! * wz + m[15]!;
  if (w <= 1e-6) return null;
  const nx = (m[0]! * wx + m[4]! * wy + m[8]! * wz + m[12]!) / w;
  const ny = (m[1]! * wx + m[5]! * wy + m[9]! * wz + m[13]!) / w;
  return [((nx + 1) / 2) * width, ((1 - ny) / 2) * height];
}
