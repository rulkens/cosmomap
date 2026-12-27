/** An SVG path through `points`, a new stretch after each null. */
export function svgPath(points: readonly (readonly [number, number] | null)[]): string {
  return points
    .map((p, i) =>
      p ? `${i && points[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}` : '',
    )
    .join('');
}
