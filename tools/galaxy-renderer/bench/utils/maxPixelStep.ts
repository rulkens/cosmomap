/**
 * How far apart two same-sized RGBA8 images are: the largest step any one colour channel of any
 * pixel takes, and how many pixels differ at all. Alpha is not read.
 */
export function maxPixelStep(
  a: Uint8Array,
  b: Uint8Array,
): { maxStep: number; changedPixels: number } {
  let maxStep = 0;
  let changedPixels = 0;
  for (let i = 0; i < a.length; i += 4) {
    const step = Math.max(
      Math.abs(a[i]! - b[i]!),
      Math.abs(a[i + 1]! - b[i + 1]!),
      Math.abs(a[i + 2]! - b[i + 2]!),
    );
    if (step > 0) changedPixels++;
    if (step > maxStep) maxStep = step;
  }
  return { maxStep, changedPixels };
}
