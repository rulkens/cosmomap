import type { ExposureStack } from '../../@types/bench/ExposureStack';
import { clipsAt } from './clipsAt';

/**
 * The scene light (RGB floats) behind Linear-curve captures of one view. The canvas clips at white
 * far below the highlight shoulder, so an unclipped byte is just light times exposure. A pixel
 * white even at the lowest exposure has no light to give, and throws.
 */
export function linearSceneOf(stack: ExposureStack): Float32Array {
  const pixels = stack[0]!.rgba.length / 4;
  const out = new Float32Array(pixels * 3);
  for (let p = 0; p < pixels; p++) {
    let at = stack.length - 1;
    while (at >= 0 && clipsAt(stack[at]!.rgba, p)) at--;
    if (at < 0) {
      throw new Error(`view clips: pixel ${p} is white at exposure ${stack[0]!.exposure}`);
    }
    const { rgba, exposure } = stack[at]!;
    for (let c = 0; c < 3; c++) out[3 * p + c] = rgba[4 * p + c]! / 255 / exposure;
  }
  return out;
}
