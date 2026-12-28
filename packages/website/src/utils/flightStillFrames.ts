import type { FlightPose } from '../@types/FlightPose';
import type { FlightStillFrame } from '../@types/FlightStillFrame';
import type { FlightTimeline } from '../@types/FlightTimeline';
import { clamp } from './clamp.ts';

/*
 * The pictures pull back with the scroll and never rest, in log scale. The next still comes in from
 * above its size at PULL per unit of scroll, so it passes its stop at that speed; the leaving one
 * starts at the same speed and gathers: log scale = -(a u + (ln(1/END) - a) u^GATHER) over a leg.
 */
const PULL = 2.3;
const GATHER = 1.7;
// The leaving picture's size by the end of a leg, when it has faded out.
const END_SCALE = 0.12;
// Shares of a leg. The rim closes in first: the leaving picture's straight edges are inside the stage
// from its first step.
const RIM_IN = 0.07;
// A still with a cut-out has dissolved off its subject by here: soon, or its own black sky would
// shrink over the next picture as a dark oval.
const SKY_GONE = 0.2;
// The shrinking subject fades from here to the leg's end, small by then.
const FADE_FROM = 0.7;

/**
 * The stills at a pose, one frame per stop (`cutouts` says which have one). The stop just passed lies
 * on top and shrinks towards the middle of the next one's, which lies solid under it; a cut-out stays
 * on when its still has dissolved. Past the last stop its still stays.
 */
export function flightStillFrames(
  pose: FlightPose,
  { knots }: FlightTimeline,
  cutouts: readonly boolean[],
): FlightStillFrame[] {
  const last = cutouts.length - 1;
  const from = Math.min(pose.index, last);
  const travel = from < last ? pose.travel : 0;
  const rate = from < last ? PULL * (knots[from + 1]!.at - knots[from]!.at) : 0;
  const scale = Math.exp(-rate * travel + (Math.log(END_SCALE) + rate) * travel ** GATHER);
  const fade = 1 - clamp((travel - FADE_FROM) / (1 - FADE_FROM), 0, 1);
  return cutouts.map((cut, k) => {
    if (k === from) {
      return {
        opacity: cut ? (1 - clamp(travel / SKY_GONE, 0, 1)) ** 2 : fade,
        scale,
        // Fast at first, ahead of the edges.
        feather: 1 - (1 - clamp(travel / RIM_IN, 0, 1)) ** 2,
        cutout: cut ? fade : 0,
      };
    }
    if (k !== from + 1) return { opacity: 0, scale: 1, feather: 0, cutout: 0 };
    // The last still has nothing to hand its speed to, so it settles.
    const left = k === last ? (1 - travel) ** 2 : 1 - travel;
    return { opacity: 1, scale: Math.exp(rate * left), feather: 0, cutout: 0 };
  });
}
