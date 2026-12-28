/**
 * The bench pose looking straight down, the disc's x to the right and z down, whose square frame
 * spans ±`radius` x 10 model units about the centre (half fov 22.5°).
 */
export function benchView(radius: number): string {
  const distance = (radius * 10) / Math.tan(Math.PI / 8);
  // Straight down is degenerate for the camera basis, hence 89.4°.
  return `view=${(Math.PI / 2).toFixed(5)}:${((89.4 * Math.PI) / 180).toFixed(5)}:${distance.toFixed(3)}`;
}
