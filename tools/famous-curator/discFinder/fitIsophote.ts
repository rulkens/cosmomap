import type { DiscFinderImage } from '../@types/discFinder/DiscFinderImage';
import { sampleBilinear } from '../../utils/image/sampleBilinear';
import { quantileOf } from '../../utils/math/quantileOf';

const SAMPLES = 72;

/** The ellipse of semi-major axis `a` about `(x, y)` along which the light varies least. */
export function fitIsophote(
  image: DiscFinderImage,
  x: number,
  y: number,
  a: number,
): { q: number; pa: number; level: number; scatter: number } {
  const { data, width, height } = image;
  const values = new Float64Array(SAMPLES);
  const measure = (q: number, pa: number) => {
    const c = Math.cos(pa);
    const s = Math.sin(pa);
    for (let k = 0; k < SAMPLES; k++) {
      const t = (2 * Math.PI * k) / SAMPLES;
      const u = a * Math.cos(t);
      const v = a * q * Math.sin(t);
      values[k] = sampleBilinear(data, width, height, x + u * c - v * s, y + u * s + v * c);
    }
    const level = quantileOf(values, 0.5);
    let spread = 0;
    for (const value of values) spread += Math.min(Math.abs(value - level), level);
    return { q, pa, level, scatter: spread / SAMPLES / (level || 1) };
  };
  let best = measure(1, 0);
  for (let q = 0.1; q < 0.99; q += 0.06)
    for (let k = 0; k < 24; k++) {
      const next = measure(q, (k * Math.PI) / 24);
      if (next.scatter < best.scatter) best = next;
    }
  const coarse = best;
  for (let dq = -2; dq <= 2; dq++)
    for (let dp = -3; dp <= 3; dp++) {
      const q = Math.min(1, Math.max(0.08, coarse.q + dq * 0.012));
      const next = measure(q, coarse.pa + (dp * Math.PI) / 96);
      if (next.scatter < best.scatter) best = next;
    }
  return best;
}
