/**
 * The warp's height against `rel` = (R - onset) / (outer - onset): a parabola to the disc's
 * edge, then its tangent. Measured warps end in straight tips, and the parabola carried on
 * would lift an outskirt at 1.7 outer radii several times the edge's height.
 * `discWarp.wesl`'s `warpRise` is this.
 */
export function warpRise(rel: number): number {
  return rel <= 1 ? rel * rel : 2 * rel - 1;
}
