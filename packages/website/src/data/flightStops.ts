import type { FlightStop } from '../@types/FlightStop';

/**
 * The stops on the hero flight, as seconds into `earth-to-universe-v3.mp4`.
 * This table drives the page (captions, scroll pacing, where the film rests)
 * and `npm run site:flight-stills`, which shoots each stop at `atSec`: change a
 * time and re-run the tool, or the still and the film disagree. Each name is
 * something drawn on screen at that second (the film has no labels); every time
 * is a whole frame of the 24 fps film (`atSec` × 24 is an integer).
 */
export const FLIGHT_STOPS: readonly FlightStop[] = [
  { id: 'earth', atSec: 0, name: 'Earth' },
  {
    id: 'outer-planets',
    atSec: 10.5,
    name: 'Our solar system',
    line: 'The outer planets, Jupiter, Saturn, Uranus and Neptune give us a sense of scale of the vast distances.',
  },
  { id: 'milky-way', atSec: 22.5, name: 'The Milky Way', factId: 'galactic-centre-light' },
  {
    id: 'cosmic-web',
    atSec: 31.5,
    name: 'The cosmic web',
    factId: 'cosmic-web-map',
    line: 'The largest structures of our universe become visible as a glow, tracing the density of visible and dark matter.',
  },
  {
    id: 'universe',
    atSec: 40,
    name: 'The observable universe',
    line: 'Looking further in space is looking back in time, at the edge, we’re looking back almost to the Big Bang.',
  },
];
