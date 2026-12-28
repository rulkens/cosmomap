/** Crest distance that still counts as the same arm, disc radii: 0.03, or half a wider arm. */
export function matchTolerance(width: number): number {
  return Math.max(0.03, width / 2);
}
