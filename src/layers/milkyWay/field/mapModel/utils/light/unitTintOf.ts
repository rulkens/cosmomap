import type { Vec3 } from '../../../../../../../packages/shared/src/@types/math/Vec3';

/** A tint of unit luminance, so what it colours keeps the flux it was asked for. */
export function unitTintOf([r, g, b]: Readonly<Vec3>): Vec3 {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [r / y, g / y, b / y];
}
