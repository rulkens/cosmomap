/**
 * Adds a `side`-square repeating plane `from`, read `shift` texels further along
 * y, into `into`. Whole rows at a time: it runs for every plane of every slope.
 */
export function addShiftedDown(
  into: Float32Array,
  from: Float32Array,
  shift: number,
  side: number,
): void {
  const whole = Math.floor(shift);
  const part = shift - whole;
  const wrap = (i: number) => i & (side - 1);
  for (let y = 0; y < side; y++) {
    const near = wrap(y + whole) * side;
    const far = wrap(y + whole + 1) * side;
    const row = y * side;
    for (let x = 0; x < side; x++) {
      into[row + x]! += from[near + x]! * (1 - part) + from[far + x]! * part;
    }
  }
}
