/** Slope of the straight line fitted to `[x, y]` points; null when they share one `x`. */
export function leastSquaresSlope(points: readonly (readonly [number, number])[]): number | null {
  let meanX = 0;
  let meanY = 0;
  for (const [x, y] of points) {
    meanX += x / points.length;
    meanY += y / points.length;
  }
  let across = 0;
  let along = 0;
  for (const [x, y] of points) {
    across += (x - meanX) * (y - meanY);
    along += (x - meanX) ** 2;
  }
  return along > 0 ? across / along : null;
}
