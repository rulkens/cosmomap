import { DUST_WEDGE_COUNT } from '../dustScore.constants';
import { wedgeOf } from './wedgeOf';

/**
 * A statistic of two images' moments over `mask`, with its standard error from leaving
 * out one azimuthal wedge at a time. `statistic` gets (varA, varB, covariance).
 */
export function wedgeJackknife(
  a: Float32Array,
  b: Float32Array,
  mask: Uint8Array,
  statistic: (varA: number, varB: number, covariance: number) => number,
): { value: number; error: number } {
  const size = Math.sqrt(a.length);
  const half = (size - 1) / 2;
  const sums = Array.from({ length: DUST_WEDGE_COUNT }, () => new Float64Array(6));
  for (let i = 0; i < a.length; i++) {
    if (!mask[i]) continue;
    const x = (i % size) - half;
    const y = Math.floor(i / size) - half;
    const s = sums[wedgeOf(x, y)]!;
    const va = a[i]!;
    const vb = b[i]!;
    s[0]!++;
    s[1]! += va;
    s[2]! += vb;
    s[3]! += va * va;
    s[4]! += vb * vb;
    s[5]! += va * vb;
  }
  const used = sums.filter((s) => s[0]! > 0);
  const total = new Float64Array(6);
  for (const s of used) for (let k = 0; k < 6; k++) total[k]! += s[k]!;
  const evaluate = (without?: Float64Array) => {
    const [n, sa, sb, aa, bb, ab] = Array.from(total, (t, k) => t - (without?.[k] ?? 0));
    return statistic(
      aa! / n! - (sa! / n!) ** 2,
      bb! / n! - (sb! / n!) ** 2,
      ab! / n! - (sa! * sb!) / n! ** 2,
    );
  };
  const left = used.map((s) => evaluate(s));
  const mean = left.reduce((x, y) => x + y, 0) / left.length;
  const spread = left.reduce((x, y) => x + (y - mean) ** 2, 0);
  return { value: evaluate(), error: Math.sqrt(((left.length - 1) / left.length) * spread) };
}
