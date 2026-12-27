/** A `side`-square repeating plane `from` read `shift` texels further along x. */
export function shiftedAlong(from: Float32Array, shift: number, side: number): Float32Array {
  const out = new Float32Array(side * side);
  const whole = Math.floor(shift);
  const part = shift - whole;
  const wrap = (i: number) => i & (side - 1);
  for (let row = 0; row < side * side; row += side) {
    for (let x = 0; x < side; x++) {
      out[row + x] =
        from[row + wrap(x + whole)]! * (1 - part) + from[row + wrap(x + whole + 1)]! * part;
    }
  }
  return out;
}
