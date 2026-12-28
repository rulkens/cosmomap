import type { FlightCutouts } from '../@types/FlightCutouts';

/**
 * Read by `npm run site:flight-stills`, which shoots to these numbers, and by the page, which places
 * a cut-out with them: change one and re-shoot. The upright target stands above the middle, so that
 * the subject clears the caption.
 */
export const FLIGHT_CUTOUTS: FlightCutouts = {
  target: { landscape: [0.5, 0.5], portrait: [0.5, 0.4] },
  // Earth lies wholly inside its still; the orbits and the galaxy disc run past theirs.
  scale: { earth: 1, 'outer-planets': 2, 'milky-way': 2 },
};
