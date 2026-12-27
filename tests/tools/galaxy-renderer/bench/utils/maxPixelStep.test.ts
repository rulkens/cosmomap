import { describe, it, expect } from 'vitest';
import { maxPixelStep } from '../../../../../tools/galaxy-renderer/bench/utils/maxPixelStep';

const image = (...pixels: number[][]): Uint8Array => Uint8Array.from(pixels.flat());

describe('maxPixelStep', () => {
  it('reads the worst channel, not the mean', () => {
    const a = image([9, 9, 9, 255], [9, 9, 9, 255], [9, 9, 9, 255]);
    const b = image([9, 9, 9, 255], [9, 9, 12, 255], [9, 9, 9, 255]);
    expect(maxPixelStep(a, b)).toEqual({ maxStep: 3, changedPixels: 1 });
  });

  it('ignores alpha', () => {
    expect(maxPixelStep(image([1, 2, 3, 255]), image([1, 2, 3, 0]))).toEqual({
      maxStep: 0,
      changedPixels: 0,
    });
  });
});
