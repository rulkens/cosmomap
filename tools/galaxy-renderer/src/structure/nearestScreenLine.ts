/** Index of the polyline passing closest to `at` within `reach` px, or -1. */
export function nearestScreenLine(
  lines: readonly (readonly (readonly [number, number] | null)[])[],
  [x, y]: readonly [number, number],
  reach: number,
): number {
  let best = -1;
  let gap = reach;
  lines.forEach((points, index) => {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      if (!a || !b) continue;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const t = Math.min(
        1,
        Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)),
      );
      const distance = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
      if (distance < gap) {
        gap = distance;
        best = index;
      }
    }
  });
  return best;
}
