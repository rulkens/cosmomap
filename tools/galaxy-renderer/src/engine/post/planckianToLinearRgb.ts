import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';

/**
 * A blackbody's light at `kelvin` as linear Rec.709 at luminance 1, for white points. 2222-25000 K.
 *
 * @note Not `temperatureToLinearRgb`: a star-colour fit with a seam at 6600 K.
 */
export function planckianToLinearRgb(kelvin: number): Vec3 {
  // Kim et al.'s cubic approximation of the Planckian locus, in CIE 1931 xy.
  const t = 1000 / kelvin;
  const x =
    kelvin < 4000
      ? -0.2661239 * t ** 3 - 0.2343589 * t ** 2 + 0.8776956 * t + 0.17991
      : -3.0258469 * t ** 3 + 2.1070379 * t ** 2 + 0.2226347 * t + 0.24039;
  const y =
    kelvin < 4000
      ? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867
      : 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
  // xyY at Y = 1 to XYZ, then XYZ to linear Rec.709.
  const [X, Z] = [x / y, (1 - x - y) / y];
  return [
    3.2404542 * X - 1.5371385 - 0.4985314 * Z,
    -0.969266 * X + 1.8760108 + 0.041556 * Z,
    0.0556434 * X - 0.2040259 + 1.0572252 * Z,
  ];
}
