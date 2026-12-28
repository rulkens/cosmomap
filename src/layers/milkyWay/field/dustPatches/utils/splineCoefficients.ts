const POLE = Math.sqrt(3) - 2;

/** Cubic B-spline coefficients of an image, mirrored at its edges (scipy's prefilter). */
export function splineCoefficients(
  src: Float32Array,
  width: number,
  height: number,
): Float32Array<ArrayBuffer> {
  const out = Float32Array.from(src);
  const line = (start: number, step: number, n: number) => {
    if (n < 2) return;
    const c = Array.from({ length: n }, (_, i) => out[start + i * step]! * 6);
    // The causal start value of the mirrored signal; the pole is small, so 24 terms are exact in f32.
    let first = c[0]!;
    for (let k = 1, z = POLE; k < 24; k++, z *= POLE) {
      const m = k % (2 * n - 2);
      first += z * c[m < n ? m : 2 * n - 2 - m]!;
    }
    c[0] = first;
    for (let i = 1; i < n; i++) c[i]! += POLE * c[i - 1]!;
    c[n - 1] = (POLE / (POLE * POLE - 1)) * (c[n - 1]! + POLE * c[n - 2]!);
    for (let i = n - 2; i >= 0; i--) c[i] = POLE * (c[i + 1]! - c[i]!);
    c.forEach((v, i) => (out[start + i * step] = v));
  };
  for (let y = 0; y < height; y++) line(y * width, 1, width);
  for (let x = 0; x < width; x++) line(x, width, height);
  return out;
}
