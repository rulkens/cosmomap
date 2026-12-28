import type { DustScoreImage } from '../../../@types/matcher/DustScoreImage';
import { TRACE_HOLE_COVER, TRACE_HOLE_REACH } from './structureTrace.constants';

/** Summed-area table, one row and column of zeros first. */
function sums(values: ArrayLike<number>, width: number, height: number): Float64Array {
  const out = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += values[y * width + x]!;
      out[(y + 1) * (width + 1) + x + 1] = out[y * (width + 1) + x + 1]! + row;
    }
  }
  return out;
}

/**
 * Closes pinholes in a coverage mask (masked stars, pixels without an estimate): a pixel is
 * observed if enough of its neighbourhood is, and a hole takes the observed mean around it.
 * Untouched, each pinhole would blank a margin many times its size.
 */
export function fillCoverageHoles(
  image: DustScoreImage,
  coverage: ArrayLike<number>,
): { image: DustScoreImage; coverage: Uint8Array } {
  const { width, height, column } = image;
  const reach = Math.round(image.radius * TRACE_HOLE_REACH);
  const seen = Float32Array.from(coverage, (v) => (v ? 1 : 0));
  const counts = sums(seen, width, height);
  const totals = sums(
    seen.map((s, i) => s * column[i]!),
    width,
    height,
  );
  const filled = Float32Array.from(column);
  const covered = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - reach);
      const right = Math.min(width, x + reach + 1);
      const top = Math.max(0, y - reach) * (width + 1);
      const bottom = Math.min(height, y + reach + 1) * (width + 1);
      const box = (table: Float64Array) =>
        table[bottom + right]! - table[bottom + left]! - table[top + right]! + table[top + left]!;
      const count = box(counts);
      const i = y * width + x;
      if (count <= TRACE_HOLE_COVER * (right - left) * ((bottom - top) / (width + 1))) continue;
      covered[i] = 1;
      if (!seen[i]) filled[i] = box(totals) / count;
    }
  return { image: { ...image, column: filled }, coverage: covered };
}
