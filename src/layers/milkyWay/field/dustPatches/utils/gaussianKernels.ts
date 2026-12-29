/**
 * Up to four Gaussians' weights as `blur.wesl` reads them: vec4s, the first's x the widest radius,
 * then one an offset from 0 to it, a channel each (scipy's: truncated at 4 sigma, summing to 1).
 */
export function gaussianKernels(sigmas: readonly number[]): Float32Array<ArrayBuffer> {
  const radii = sigmas.map((sigma) => Math.floor(4 * sigma + 0.5));
  const widest = Math.max(...radii);
  const out = new Float32Array(4 * (widest + 2));
  out[0] = widest;
  sigmas.forEach((sigma, channel) => {
    const weights = Array.from({ length: radii[channel]! + 1 }, (_, k) =>
      Math.exp(-(k * k) / (2 * sigma * sigma)),
    );
    const total = weights.reduce((sum, v, k) => sum + (k ? 2 * v : v), 0);
    weights.forEach((v, k) => (out[4 * (k + 1) + channel] = v / total));
  });
  return out;
}
