/** A `RangeRule`'s test for a number above `least` and at most `most`. */
export function over(least: number, most = Infinity) {
  const upTo = most === Infinity ? '' : ` and at most ${most}`;
  return [(v: number) => v > least && v <= most, `over ${least}${upTo}`] as const;
}
