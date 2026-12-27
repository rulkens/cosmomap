const WHITE = 250; // A byte from here up may have clipped.

/** Whether pixel `p` of an RGBA8 capture is at white, where the canvas holds no light to read. */
export const clipsAt = (rgba: Uint8Array, p: number): boolean =>
  Math.max(rgba[4 * p]!, rgba[4 * p + 1]!, rgba[4 * p + 2]!) >= WHITE;
