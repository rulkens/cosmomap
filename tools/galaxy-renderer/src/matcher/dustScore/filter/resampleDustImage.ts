import type { DustScoreImage } from '../../../../@types/matcher/DustScoreImage';
import { sampleShrunk } from './sampleShrunk';

/**
 * The image on a `size` work grid: disc centred, outer radius `workRadius` pixels. Pixels
 * the image's `validity` rules out neither bleed into their neighbours nor count.
 */
export function resampleDustImage(
  image: DustScoreImage,
  size: number,
  workRadius: number,
): { column: Float32Array; valid: Uint8Array } {
  const { width, height, centerX, centerY, radius, validity } = image;
  const step = radius / workRadius;
  const reach = ((size - 1) / 2) * step;
  const sample = (source: Float32Array) =>
    sampleShrunk(source, width, height, centerX - reach, centerY - reach, step, size);
  if (!validity) {
    return { column: sample(image.column), valid: new Uint8Array(size * size).fill(1) };
  }
  const weight = Float32Array.from(validity, (v) => (v ? 1 : 0));
  const share = sample(weight);
  const column = sample(image.column.map((v, i) => v * weight[i]!));
  return {
    column: column.map((v, i) => v / Math.max(share[i]!, 1e-6)),
    valid: Uint8Array.from(share, (w) => (w > 0.9 ? 1 : 0)),
  };
}
