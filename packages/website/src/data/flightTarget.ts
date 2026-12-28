import type { FlightShape } from '../@types/FlightShape';

/**
 * How far down every flight still the camera's target lies, as a share of its height; across, it is
 * always in the middle. Read by `npm run site:flight-stills`, which shoots to these numbers, and by the
 * page, which crops and zooms about them: change one and re-shoot. The upright target stands above the
 * middle, so that the subject clears the caption.
 */
export const FLIGHT_TARGET: Record<FlightShape, number> = { landscape: 0.5, portrait: 0.4 };
