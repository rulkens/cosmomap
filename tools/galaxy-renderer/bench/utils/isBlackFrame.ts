/** No channel of any RGBA8 pixel is lit: the frame shows nothing, so its time means nothing. */
export const isBlackFrame = (rgba: Uint8Array | Uint8ClampedArray): boolean =>
  rgba.every((value, i) => i % 4 === 3 || value === 0);
