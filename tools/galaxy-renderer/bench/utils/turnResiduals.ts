/**
 * For an eye that only turned about world y: how far each square frame is from the one before
 * it, warped onto it. The warp is exact for a fixed eye, so what is left is the renderer's (and
 * a little resampling), in 8-bit luminance levels.
 */
export function turnResiduals(
  frames: readonly Uint8Array[],
  size: number,
  fovY: number,
  el: number,
  stepRad: number,
): Float32Array[] {
  const half = Math.tan(fovY / 2);
  const ce = Math.cos(el);
  const se = Math.sin(el);
  const cosStep = Math.cos(stepRad);
  const sinStep = Math.sin(stepRad);
  return frames.slice(1).map((frame, f) => {
    const before = frames[f]!;
    const residual = new Float32Array(size * size);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const x = (((col + 0.5) / size) * 2 - 1) * half;
        const y = (1 - ((row + 0.5) / size) * 2) * half;
        // The ray in the current camera's level frame: forward is pitched down by `el`.
        const forward = ce + y * se;
        const up = y * ce - se;
        // Heading grew by `stepRad`, so the same ray lies that far to the right of the old one.
        const oldRight = x * cosStep + forward * sinStep;
        const oldForward = forward * cosStep - x * sinStep;
        const depth = oldForward * ce - up * se;
        const u = ((oldRight / depth / half + 1) / 2) * size - 0.5;
        const v = ((1 - (up * ce + oldForward * se) / depth / half) / 2) * size - 0.5;
        const u0 = Math.floor(u);
        const v0 = Math.floor(v);
        if (u0 < 0 || v0 < 0 || u0 >= size - 1 || v0 >= size - 1) continue;
        const at = v0 * size + u0;
        const tu = u - u0;
        const top = before[at]! * (1 - tu) + before[at + 1]! * tu;
        const low = before[at + size]! * (1 - tu) + before[at + size + 1]! * tu;
        const warped = top * (1 - (v - v0)) + low * (v - v0);
        residual[row * size + col] = Math.abs(warped - frame[row * size + col]!);
      }
    }
    return residual;
  });
}
