// Most the nucleus may hold, in the disc's area mean, and the radius that reaches to.
const CAP = 4;
const REACH = 0.15;
// Radii over which the cap lets go: a hard edge draws a disc where the column stands over it.
const EASE = 0.1;

/**
 * A log-polar dust column (ring major, rings from `rMin` to 1) with each nuclear ring's mean held
 * to CAP times the area mean: there the 8 um glow is more heating than opacity. A ring is scaled
 * as one, so its lanes keep their contrast.
 */
export function capNucleusColumn(
  column: Float32Array,
  columns: number,
  rMin: number,
): Float32Array {
  const rings = column.length / columns;
  const radius = (ring: number) => rMin ** (1 - (ring + 0.5) / rings);
  const means = Array.from(
    { length: rings },
    (_, ring) =>
      column.subarray(ring * columns, (ring + 1) * columns).reduce((sum, value) => sum + value, 0) /
      columns,
  );
  let sum = 0;
  let area = 0;
  for (let ring = 0; ring < rings; ring++) {
    sum += means[ring]! * radius(ring) ** 2;
    area += radius(ring) ** 2;
  }
  const ceiling = (CAP * sum) / area;
  return column.map((value, cell) => {
    const ring = Math.floor(cell / columns);
    const held = Math.min(1, Math.max(0, (REACH + EASE / 2 - radius(ring)) / EASE));
    return value * (1 - held * Math.max(0, 1 - ceiling / means[ring]!));
  });
}
