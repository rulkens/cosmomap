/**
 * Smooth noise of unit variance on a `side` x `side` x `depth` grid that repeats
 * on all three axes, its lattice `cell` texels apart (`side` a multiple of it).
 */
export function wrappingNoise(
  side: number,
  depth: number,
  cell: number,
  random: () => number,
): Float32Array {
  const across = side / cell;
  const up = Math.max(1, Math.round(depth / cell));
  const lattice = Float32Array.from({ length: across * across * up }, () => random() - 0.5);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const near = Int32Array.from({ length: side }, (_, x) => Math.floor(x / cell));
  const part = Float64Array.from({ length: side }, (_, x) => ease((x / cell) % 1));
  // The lattice blended down to one z and y, then read along x.
  const sheet = new Float64Array(across * across);
  const row = new Float64Array(across + 1);
  const out = new Float32Array(side * side * depth);
  let sum = 0;
  let squares = 0;
  let at = 0;
  for (let z = 0; z < depth; z++) {
    const c = (z * up) / depth;
    const low = Math.floor(c) * sheet.length;
    const high = ((Math.floor(c) + 1) % up) * sheet.length;
    const fz = ease(c % 1);
    for (let i = 0; i < sheet.length; i++) {
      sheet[i] = lattice[low + i]! * (1 - fz) + lattice[high + i]! * fz;
    }
    for (let y = 0; y < side; y++) {
      const first = near[y]! * across;
      const next = ((near[y]! + 1) % across) * across;
      const fy = part[y]!;
      for (let i = 0; i < across; i++) {
        row[i] = sheet[first + i]! * (1 - fy) + sheet[next + i]! * fy;
      }
      row[across] = row[0]!;
      for (let x = 0; x < side; x++) {
        const i = near[x]!;
        const value = row[i]! + (row[i + 1]! - row[i]!) * part[x]!;
        out[at++] = value;
        sum += value;
        squares += value * value;
      }
    }
  }
  const mean = sum / out.length;
  const rms = Math.sqrt(squares / out.length - mean * mean);
  for (let i = 0; i < out.length; i++) out[i] = (out[i]! - mean) / rms;
  return out;
}
