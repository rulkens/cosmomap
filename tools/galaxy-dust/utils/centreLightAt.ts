import type { CentreGaussian } from '../@types/CentreGaussian';

/** Light and colour flux of `parts` at a disc point, in the units of a map times its disc's light. */
export function centreLightAt(
  parts: readonly CentreGaussian[],
  x: number,
  z: number,
): [light: number, flux: number] {
  let light = 0;
  let flux = 0;
  for (const part of parts) {
    const cos = Math.cos(part.angle);
    const sin = Math.sin(part.angle);
    const u = x * cos + z * sin - part.at;
    const v = z * cos - x * sin;
    const value =
      (part.light * Math.exp(-0.5 * ((u / part.along) ** 2 + (v / part.across) ** 2))) /
      (2 * part.along * part.across);
    light += value;
    flux += value * part.gr;
  }
  return [light, flux];
}
