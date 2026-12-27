import { fft2dInPlace } from './fft2dInPlace';
import {
  TRACE_COLUMNS,
  TRACE_ELONGATION,
  TRACE_MIN_ALONG_SIGMA,
  TRACE_PAD_ROWS,
  TRACE_ROWS,
  TRACE_SLOPES,
  TRACE_STRIDE,
} from '../structureTrace.constants';

// Read once: the test runner turns every use of an import into a getter call, too slow here.
const COLUMNS = TRACE_COLUMNS;
const ELONGATION = TRACE_ELONGATION;
const MIN_ALONG_SIGMA = TRACE_MIN_ALONG_SIGMA;
const ROWS = TRACE_ROWS;
const PAD_ROWS = TRACE_PAD_ROWS;

/**
 * Oriented ridge filters (elongated second derivative of a Gaussian) for every slope and both
 * winding senses: `bank[slope][row * columns + column]`, the maximum over the given widths.
 * The second bank is the first's kernels mirrored in rows, so their gains are computed once.
 */
export function ridgeBank(
  flat: Float32Array,
  scales: readonly number[],
): [Float32Array[], Float32Array[]] {
  const width = COLUMNS;
  const height = ROWS + 2 * PAD_ROWS;
  const size = width * height;
  const spectrumRe = new Float64Array(size);
  const spectrumIm = new Float64Array(size);
  for (let y = 0; y < height; y++) {
    let row = Math.abs(y - PAD_ROWS);
    if (row >= ROWS) row = 2 * (ROWS - 1) - row;
    for (let x = 0; x < width; x++) spectrumRe[y * width + x] = flat[row * width + x]!;
  }
  fft2dInPlace(spectrumRe, spectrumIm, width);

  const re = new Float64Array(size);
  const im = new Float64Array(size);
  const first = new Float64Array(size);
  const second = new Float64Array(size);
  const banks: [Float32Array[], Float32Array[]] = [[], []];
  for (const slope of TRACE_SLOPES) {
    const angle = Math.atan(slope / TRACE_STRIDE);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const best = banks.map((bank) => {
      const plane = new Float32Array(ROWS * width).fill(-Infinity);
      bank.push(plane);
      return plane;
    });
    // Each kernel is real and even, so two filtered images come out of one inverse
    // transform, as its real and imaginary parts.
    for (let pair = 0; pair < scales.length; pair += 2) {
      const two = [scales[pair]!, scales[pair + 1]];
      for (let y = 0; y < height; y++) {
        const ky = (2 * Math.PI * (y < height / 2 ? y : y - height)) / height;
        for (let x = 0; x < width; x++) {
          const kx = (2 * Math.PI * (x < width / 2 ? x : x - width)) / width;
          const along = cos * kx + sin * ky;
          const across = -sin * kx + cos * ky;
          const i = y * width + x;
          for (let n = 0; n < 2; n++) {
            const s = two[n];
            let gain = 0;
            if (s !== undefined) {
              const alongSigma = Math.max(ELONGATION * s, MIN_ALONG_SIGMA);
              const a = (s * across) ** 2;
              gain = a * Math.exp(-0.5 * (a + (alongSigma * along) ** 2));
            }
            (n === 0 ? first : second)[i] = gain;
          }
        }
      }
      banks.forEach((_, sense) => {
        for (let y = 0; y < height; y++) {
          const from = sense === 0 ? y : (height - y) % height;
          for (let x = 0; x < width; x++) {
            const i = y * width + x;
            const g = first[from * width + x]!;
            const h = second[from * width + x]!;
            // conj(spectrum * (g + i h)): a forward transform then inverts it.
            re[i] = spectrumRe[i]! * g - spectrumIm[i]! * h;
            im[i] = -(spectrumIm[i]! * g + spectrumRe[i]! * h);
          }
        }
        fft2dInPlace(re, im, width);
        const plane = best[sense]!;
        const offset = PAD_ROWS * width;
        for (let i = 0; i < plane.length; i++) {
          const value = re[offset + i]! / size;
          if (value > plane[i]!) plane[i] = value;
          if (two[1] === undefined) continue;
          const other = -im[offset + i]! / size;
          if (other > plane[i]!) plane[i] = other;
        }
      });
    }
  }
  return banks;
}
