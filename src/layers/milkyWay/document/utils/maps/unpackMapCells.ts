/** `packMapCells` backwards; `bits` 8 gives a `Uint8Array`, more a `Uint16Array`. */
export function unpackMapCells(
  bytes: Uint8Array,
  width: number,
  bits: number,
): Uint8Array | Uint16Array {
  const wide = bits > 8;
  const count = wide ? bytes.length / 2 : bytes.length;
  const cells = Int32Array.from({ length: count }, (_, i) => {
    if (!wide) return bytes[i]!;
    const zigzag = bytes[i]! | (bytes[count + i]! << 8);
    return (zigzag >>> 1) ^ -(zigzag & 1);
  });
  for (let i = 0; i < count; i++) if (i % width) cells[i]! += cells[i - 1]!;
  for (let i = width; i < count; i++) cells[i]! += cells[i - width]!;
  if (!wide) return Uint8Array.from(cells);
  const step = 2 ** (16 - bits);
  // The brightest code rounds up to one past the range: held to it.
  return Uint16Array.from(cells, (cell) => Math.min(65535, (cell & 65535) * step));
}
