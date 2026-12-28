/** A `RangeRule`'s test for a power of two from `least` to `most`. */
export function powerOfTwo(least: number, most: number) {
  return [
    (v: number) => v >= least && v <= most && Number.isInteger(Math.log2(v)),
    `a power of two, ${least} to ${most},`,
  ] as const;
}
