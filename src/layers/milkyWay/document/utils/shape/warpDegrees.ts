/** The angle a disc's edge stands off the plane, for a `warpStrength`: `warpFromAngle` undone. */
export function warpDegrees(strength: number): number {
  return (Math.atan(0.4 * strength) * 180) / Math.PI;
}
