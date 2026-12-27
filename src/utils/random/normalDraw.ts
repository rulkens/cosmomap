/**
 * One draw of a standard normal from a uniform stream (Box–Muller).
 *
 * @note Not `gaussian` in `packages/shared`: that takes the log of `u`, this of `1 - u`, and
 * changing it would redraw every seeded galaxy.
 */
export function normalDraw(random: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}
