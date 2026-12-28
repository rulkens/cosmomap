/**
 * The b/a a galaxy's photo is laid out flat by: the catalogue's (the magnitude seed's where it
 * states one, else the famous seed's). Any other ratio shows the maps at a tilt they were not made
 * at.
 */
export function tiltRatioOf(catalogue: number | undefined, others: readonly number[]): number {
  return catalogue ?? Math.min(1, ...others);
}
