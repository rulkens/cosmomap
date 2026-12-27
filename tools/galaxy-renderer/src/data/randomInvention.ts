import type { Invention } from '../../@types/link/Invention';
import { drawShapeValues } from './drawShapeValues';
import { RANDOM_TYPE_WEIGHTS } from './randomTypeWeights.constants';

/** The galaxy Randomize goes to from one of type `previous`: never that type again. */
export function randomInvention(rng: () => number, previous: string): Invention {
  // The list's eight E classes would crowd out the rest if it were drawn evenly.
  const types = RANDOM_TYPE_WEIGHTS.filter(([type]) => type !== previous);
  let drawn = rng() * types.reduce((sum, [, weight]) => sum + weight, 0);
  const hubbleType = (types.find(([, weight]) => (drawn -= weight) < 0) ?? types.at(-1)!)[0];
  const seed = (rng() * 1e9) | 0;
  return { hubbleType, seed, draw: drawShapeValues(hubbleType, rng) };
}
