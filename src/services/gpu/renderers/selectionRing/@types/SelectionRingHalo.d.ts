import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';

/** One ring to draw. `ringRadiusPx` is the ink's outer edge and `strokePx` its visible width, both
 *  final device px; `alpha` 1 is opaque. */
export type SelectionRingHalo = {
  readonly worldPos: Readonly<Vec3>;
  readonly ringRadiusPx: number;
  readonly strokePx: number;
  readonly alpha: number;
};
