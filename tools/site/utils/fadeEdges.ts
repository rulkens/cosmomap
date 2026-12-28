/**
 * Fades an RGBA picture's alpha to nothing over `share` of its shorter side at each edge, in place:
 * a line that still leaves a cut-out's canvas ends softly instead of being sliced.
 */
export function fadeEdges(
  rgba: Uint8Array,
  width: number,
  height: number,
  share: number,
): Uint8Array {
  const band = share * Math.min(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = Math.min(1, Math.min(x, y, width - 1 - x, height - 1 - y) / band);
      if (t < 1) rgba[4 * (y * width + x) + 3]! *= t * t * (3 - 2 * t);
    }
  }
  return rgba;
}
