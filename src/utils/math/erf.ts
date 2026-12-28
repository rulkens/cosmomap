/** The error function to 4e-4 (Winitzki's approximation). */
export function erf(x: number): number {
  const square = x * x;
  const fit = 0.147 * square;
  return Math.sign(x) * Math.sqrt(1 - Math.exp((-square * (4 / Math.PI + fit)) / (1 + fit)));
}
