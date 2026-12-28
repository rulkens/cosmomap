import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';
import { blurImage } from '../filter/blurImage';
import { DUST_BAND_COUNT } from '../dustScore.constants';
import { sampleShrunk } from '../filter/sampleShrunk';

/**
 * Band standard deviation that unit white noise in a source of disc radius `radius`
 * leaves after the resample to the work grid. Measured on a patch, not derived.
 */
export function noiseBandGain(
  radius: number,
  workRadius: number,
  sigmas: readonly number[],
): number[] {
  const step = radius / workRadius;
  const patch = 256;
  const size = Math.ceil(patch * step) + 8;
  const random = mulberry32(1);
  const noise = new Float32Array(size * size);
  for (let i = 0; i < noise.length; i++) {
    noise[i] = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  }
  // The 0.3 px offset keeps a unit step from landing on source pixel centres.
  const sampled = sampleShrunk(noise, size, size, 0.3, 0.3, step, patch);
  const blurred = sigmas.map((sigma) => blurImage(sampled, patch, patch, sigma));
  const levels = [sampled, ...blurred];
  return Array.from({ length: DUST_BAND_COUNT }, (_, band) => {
    let sum = 0;
    let squares = 0;
    let count = 0;
    for (let row = 32; row < patch - 32; row++) {
      for (let col = 32; col < patch - 32; col++) {
        const i = row * patch + col;
        const v = levels[band]![i]! - levels[band + 1]![i]!;
        sum += v;
        squares += v * v;
        count++;
      }
    }
    return Math.sqrt(squares / count - (sum / count) ** 2);
  });
}
