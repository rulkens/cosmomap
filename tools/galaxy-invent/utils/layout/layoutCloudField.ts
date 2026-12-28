import { layoutNoise } from './layoutNoise';

/** Cells per disc radius of the coarsest octave; each next one is twice as fine. */
const COARSEST = 5;
const OCTAVES = 4;
/** Standard deviation of one octave of `layoutNoise`. */
const OCTAVE_SD = 0.21;

/**
 * A random field of zero mean and unit variance over the disc, whose power spectrum falls as
 * k^slope: exp(sd * field) is then a brightness or column with a measured galaxy's clumping.
 */
export function layoutCloudField(x: number, z: number, seed: number, slope: number): number {
  let sum = 0;
  let variance = 0;
  for (let octave = 0; octave < OCTAVES; octave++) {
    const scale = COARSEST * 2 ** octave;
    // In two dimensions an octave's amplitude goes as k^((slope + 2) / 2).
    const amplitude = 2 ** ((octave * (slope + 2)) / 2);
    sum += amplitude * (layoutNoise(x * scale, z * scale, seed + 31 * octave) - 0.5);
    variance += amplitude * amplitude;
  }
  return sum / (OCTAVE_SD * Math.sqrt(variance));
}
