/**
 * Kennicutt 1989's HII-region luminosity function dN/dL ~ L^-2, drawn over
 * four decades. The span is what produces a few 30-Doradus-class giants
 * among many dwarfs; narrowing it flattens the population into same-sized
 * dots, which is the look this tier exists to avoid.
 */
const LUMINOSITY_POWER = 2;
const LUMINOSITY_MAX = 1e4;

/** Inverse CDF of dN/dL ~ L^-a over [1, LUMINOSITY_MAX], in units of the faintest. */
function hiiLuminosity(u: number): number {
  const exp = 1 - LUMINOSITY_POWER;
  const maxPow = LUMINOSITY_MAX ** exp;
  return (u * (maxPow - 1) + 1) ** (1 / exp);
}

/** One event's luminosity; `strength` is the event's draw, 0.5 to 1.5 (the L^-2 law's uniform + 0.5). */
export function hiiLuminosityOf(event: { readonly strength: number }): number {
  return hiiLuminosity(Math.min(1, Math.max(0, event.strength - 0.5)));
}
