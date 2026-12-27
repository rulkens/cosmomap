/** A `RangeRule`'s test for a whole number, `least` or more. */
export function wholeFrom(least: number) {
  return [
    (v: number) => Number.isInteger(v) && v >= least,
    `a whole number of ${least} or more`,
  ] as const;
}
