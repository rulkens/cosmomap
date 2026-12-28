import { DUST_PATCHES_SHARPEST } from '../data/dustPatches.constants';
import { clampedGaussianBlur } from './clampedGaussianBlur';

/** Curvature (per cell) of the flow whose direction, mod pi, is `angle`. */
export function flowBend(
  angle: Float32Array,
  width: number,
  height: number,
): Float32Array<ArrayBuffer> {
  const [cos, sin] = [Math.cos, Math.sin].map((f) =>
    clampedGaussianBlur(
      angle.map((a) => f(2 * a)),
      width,
      height,
      3,
    ),
  ) as [Float32Array, Float32Array];
  return angle.map((a, at) => {
    const x = at % width;
    const y = (at - x) / width;
    const c = cos[at]!;
    const s = sin[at]!;
    const norm = Math.max(c * c + s * s, 0.2);
    const left = x > 0 ? at - 1 : at;
    const right = x < width - 1 ? at + 1 : at;
    const up = y > 0 ? at - width : at;
    const down = y < height - 1 ? at + width : at;
    const along =
      (c * (sin[right]! - sin[left]!) - s * (cos[right]! - cos[left]!)) / (right - left || 1);
    const across =
      ((c * (sin[down]! - sin[up]!) - s * (cos[down]! - cos[up]!)) * width) / (down - up || width);
    const bend = (0.5 * (along * Math.cos(a) + across * Math.sin(a))) / norm;
    return Math.min(Math.max(bend, -DUST_PATCHES_SHARPEST), DUST_PATCHES_SHARPEST);
  });
}
