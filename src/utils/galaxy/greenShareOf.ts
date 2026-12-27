/** g's flux in units of the g, r mean, at a g-r colour: linear in mixtures of light, r's is 2 less it. */
export function greenShareOf(gr: number): number {
  const ratio = 10 ** (-0.4 * gr);
  return (2 * ratio) / (1 + ratio);
}
