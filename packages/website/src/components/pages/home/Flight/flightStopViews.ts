/* flightStopViews — the flight's stops joined to their stills, their captions and what each still shows. */
import type { FlightStill } from '../../../../@types/FlightStill';
import type { FlightStopView } from '../../../../@types/FlightStopView';
import { FLIGHT_STOPS } from '../../../../data/flightStops.ts';
import { fact } from '../../../../data/fact.ts';

// What each still shows, by stop id: written from the frames, so re-read them after `npm run site:flight-stills`.
const ALT: Record<string, string> = {
  earth:
    'Earth seen from space, Africa in sunlight, against a sky full of stars. This is the first frame of the flight.',
  'outer-planets':
    'The orbits of the planets as thin nested rings around the Sun, against the stars.',
  'milky-way':
    'A spiral galaxy seen from outside, its centre bright, with faint smaller companion galaxies beside it.',
  'cosmic-web':
    'A purple glow threaded with gold filaments that meet in a bright knot, among a field of galaxies.',
  universe: 'A thin blue sphere enclosing a small cloud of galaxies around one bright point.',
};

export function flightStopViews(stills: readonly FlightStill[]): FlightStopView[] {
  return FLIGHT_STOPS.map((stop, i) => ({
    id: stop.id,
    name: stop.name,
    line: stop.line ?? (stop.factId ? (fact(stop.factId).short ?? '') : ''),
    alt: ALT[stop.id]!,
    still: stills[i]!,
    // Evenly spaced, whatever the scroll between two stops; the fill of the line follows the same spacing.
    spineTop: `${((i / (FLIGHT_STOPS.length - 1)) * 100).toFixed(2)}%`,
  }));
}
