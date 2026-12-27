import { blurImage } from '../filter/blurImage';
import { DUST_WORK_RADIUS } from '../dustScore.constants';

/**
 * How elongated the fine structure is, 0..1: the structure tensor's anisotropy over the
 * pixels of `ridge` (the fine band-pass field) above `threshold` inside `mask`.
 */
export function filamentCoherence(
  normalised: Float32Array,
  ridge: Float32Array,
  threshold: number,
  mask: Uint8Array,
  fineSigma: number,
  workRadius: number,
): number {
  const n = Math.sqrt(normalised.length);
  const smooth = blurImage(normalised, n, n, fineSigma);
  const difference = new Float32Array(smooth.length);
  const product = new Float32Array(smooth.length);
  const trace = new Float32Array(smooth.length);
  for (let i = n + 1; i < smooth.length - n - 1; i++) {
    const gx = (smooth[i + 1]! - smooth[i - 1]!) / 2;
    const gy = (smooth[i + n]! - smooth[i - n]!) / 2;
    difference[i] = gx * gx - gy * gy;
    product[i] = 2 * gx * gy;
    trace[i] = gx * gx + gy * gy;
  }
  const post = (4 * workRadius) / DUST_WORK_RADIUS;
  const [c, s, t] = [difference, product, trace].map((image) => blurImage(image, n, n, post));

  let weight = 0;
  let coherence = 0;
  for (let i = 0; i < ridge.length; i++) {
    if (!mask[i] || ridge[i]! <= threshold) continue;
    weight += ridge[i]!;
    coherence += (ridge[i]! * Math.hypot(c![i]!, s![i]!)) / Math.max(t![i]!, 1e-20);
  }
  return weight > 0 ? coherence / weight : 0;
}
