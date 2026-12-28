/** A `RangeRule`'s test for a number from `least` to `most`. */
export function between(least: number, most: number) {
  return [(v: number) => v >= least && v <= most, `${least} to ${most}`] as const;
}
