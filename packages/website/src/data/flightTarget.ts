import type { FlightTarget } from '../@types/FlightTarget';

/**
 * Read by `npm run site:flight-stills`, which shoots to these numbers, and by the page, which crops and
 * zooms about them: change one and re-shoot. The upright target stands above the middle, so that the
 * subject clears the caption.
 */
export const FLIGHT_TARGET: FlightTarget = { landscape: [0.5, 0.5], portrait: [0.5, 0.4] };
