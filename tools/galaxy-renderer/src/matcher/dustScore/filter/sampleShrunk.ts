import { blurImage } from './blurImage';

/**
 * Bilinear `size` square of a source, `step` source pixels apart from (left, top);
 * zero outside. Pre-blurred only when shrinking, against aliasing. Shared by the
 * image resample and the noise gain, which must filter alike.
 */
export function sampleShrunk(
  column: Float32Array,
  width: number,
  height: number,
  left: number,
  top: number,
  step: number,
  size: number,
): Float32Array {
  const source = step > 1 ? blurImage(column, width, height, 0.45 * step) : column;
  const output = new Float32Array(size * size);
  for (let row = 0; row < size; row++) {
    const y = top + row * step;
    const y0 = Math.floor(y);
    if (y0 < 0 || y0 >= height - 1) continue;
    const fy = y - y0;
    for (let col = 0; col < size; col++) {
      const x = left + col * step;
      const x0 = Math.floor(x);
      if (x0 < 0 || x0 >= width - 1) continue;
      const fx = x - x0;
      const i = y0 * width + x0;
      const upper = source[i]! * (1 - fx) + source[i + 1]! * fx;
      const lower = source[i + width]! * (1 - fx) + source[i + width + 1]! * fx;
      output[row * size + col] = upper * (1 - fy) + lower * fy;
    }
  }
  return output;
}
