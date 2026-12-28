/**
 * Gaussian blur of a row-major image, edges clamped. Exact taps below sigma 4; three
 * box passes above, so the cost stays flat as sigma grows.
 */
export function blurImage(
  source: Float32Array,
  width: number,
  height: number,
  sigma: number,
): Float32Array {
  const output = Float32Array.from(source);
  const scratch = new Float32Array(source.length);
  if (sigma <= 0) return output;
  if (sigma < 4) {
    const reach = Math.ceil(3.5 * sigma);
    const kernel = Array.from({ length: 2 * reach + 1 }, (_, i) =>
      Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)),
    );
    const total = kernel.reduce((sum, w) => sum + w, 0);
    const taps = Float64Array.from(kernel, (w) => w / total);
    const pass = (from: Float32Array, to: Float32Array, step: number, length: number) => {
      const lines = from.length / length;
      const lineStep = step === 1 ? length : 1;
      for (let line = 0; line < lines; line++) {
        const start = line * lineStep;
        for (let i = 0; i < length; i++) {
          let sum = 0;
          for (let k = -reach; k <= reach; k++) {
            const j = i + k < 0 ? 0 : i + k >= length ? length - 1 : i + k;
            sum += taps[k + reach]! * from[start + j * step]!;
          }
          to[start + i * step] = sum;
        }
      }
    };
    pass(output, scratch, 1, width);
    pass(scratch, output, width, height);
    return output;
  }
  // Kovesi's box widths: three boxes whose summed variance is sigma².
  const ideal = Math.sqrt((12 * sigma * sigma) / 3 + 1);
  const low = Math.floor(ideal) - (Math.floor(ideal) % 2 === 0 ? 1 : 0);
  const lowCount = Math.round((12 * sigma * sigma - 3 * low * low - 12 * low - 9) / (-4 * low - 4));
  const box = (
    from: Float32Array,
    to: Float32Array,
    radius: number,
    step: number,
    length: number,
  ) => {
    const lines = from.length / length;
    const lineStep = step === 1 ? length : 1;
    const span = 2 * radius + 1;
    for (let line = 0; line < lines; line++) {
      const start = line * lineStep;
      const at = (i: number) => from[start + (i < 0 ? 0 : i >= length ? length - 1 : i) * step]!;
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += at(k);
      for (let i = 0; i < length; i++) {
        to[start + i * step] = sum / span;
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
  };
  for (let n = 0; n < 3; n++) {
    const radius = ((n < lowCount ? low : low + 2) - 1) / 2;
    box(output, scratch, radius, 1, width);
    box(scratch, output, radius, width, height);
  }
  return output;
}
