/**
 * The cubic Hermite curve from `from` to `to`, `u` (0 to 1) of the way along a segment `width`
 * long, with `slopeFrom` and `slopeTo` per unit of `width` at its ends.
 */
export function hermiteBetween(
  from: number,
  to: number,
  slopeFrom: number,
  slopeTo: number,
  width: number,
  u: number,
): number {
  return (
    (2 * u ** 3 - 3 * u ** 2 + 1) * from +
    (u ** 3 - 2 * u ** 2 + u) * width * slopeFrom +
    (3 * u ** 2 - 2 * u ** 3) * to +
    (u ** 3 - u ** 2) * width * slopeTo
  );
}
