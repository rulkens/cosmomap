/**
 * `warpStrength` for a disc whose edge stands `degrees` off the plane as seen from its centre,
 * the warp angle of the edge-on surveys: the edge's height is 0.4 x strength x radius.
 */
export function warpFromAngle(degrees: number): number {
  return Math.tan((degrees * Math.PI) / 180) / 0.4;
}
