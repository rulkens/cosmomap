/**
 * A map's codes as a maps file holds them, before gzip: each cell less the one above, then less the
 * one to the left, which leaves a smooth map mostly near zero. A 16-bit map is first rounded to
 * `bits` and its differences zigzagged, all low bytes then all high bytes.
 */
export function packMapCells(
  codes: Uint8Array | Uint16Array,
  width: number,
  bits: number,
): Uint8Array {
  const step = codes instanceof Uint16Array ? 2 ** (16 - bits) : 1;
  const cells = Int32Array.from(codes, (code) => Math.round(code / step));
  const count = cells.length;
  // Backwards, so that each difference is taken from values not yet replaced.
  for (let i = count - 1; i >= width; i--) cells[i]! -= cells[i - width]!;
  for (let i = count - 1; i >= 0; i--) if (i % width) cells[i]! -= cells[i - 1]!;
  if (!(codes instanceof Uint16Array)) return Uint8Array.from(cells);
  const out = new Uint8Array(2 * count);
  cells.forEach((cell, i) => {
    const signed = (cell << 16) >> 16;
    const zigzag = (signed << 1) ^ (signed >> 31);
    out[i] = zigzag;
    out[count + i] = zigzag >> 8;
  });
  return out;
}
