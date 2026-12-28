// Early types’ size-luminosity relation, r band: R50 = b L^a, kpc and Lsun (Shen+2003).
const SIZE = { b: 2.88e-6, a: 0.6 };
// The Sun’s r magnitude, and a red galaxy’s B - r.
const SUN_R = 4.65;
const B_MINUS_R = 1.33;

/**
 * The Sersic index an elliptical of this half-light radius has: its luminosity by size, then
 * M_B = -9.4 log n - 14.3 (Graham & Guzmán 2003, AJ 125, 2936).
 */
export function sersicIndexOf(effectiveKpc: number): number {
  const light = (effectiveKpc / SIZE.b) ** (1 / SIZE.a);
  const magnitudeB = SUN_R - 2.5 * Math.log10(light) + B_MINUS_R;
  return 10 ** (-(magnitudeB + 14.3) / 9.4);
}
