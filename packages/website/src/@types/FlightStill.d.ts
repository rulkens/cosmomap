import type { FlightStillSources } from './FlightStillSources';

/** A flight stop's picture: a 9:20 crop for upright screens and the full frame for the rest. */
export type FlightStill = {
  portrait: FlightStillSources;
  landscape: FlightStillSources;
  /** The subject alone, for the stops that have one: an AVIF per shape, `scale` as in flightCutouts.ts. */
  cutout?: { portrait: string; landscape: string; scale: number };
};
