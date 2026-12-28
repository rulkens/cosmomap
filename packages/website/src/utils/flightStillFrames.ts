import type { FlightPose } from '../@types/FlightPose';
import type { FlightStillFrame } from '../@types/FlightStillFrame';
import { clamp } from './clamp.ts';

// The share of a leg over which the leaving still fades out, around the captions' change.
const FADE_FROM = 0.25;
const FADE_TO = 0.75;

/**
 * The stills at a pose, one frame per stop. The one just passed lies on top and fades into the next,
 * solid under it; each pulls back at a steady rate, by `zoom` per leg, and never below full size.
 * The last is at full size from its stop on.
 */
export function flightStillFrames(
  pose: FlightPose,
  stills: number,
  zoom: number,
): FlightStillFrame[] {
  const last = stills - 1;
  const from = Math.min(pose.index, last);
  const travel = from < last ? pose.travel : 0;
  const t = clamp((travel - FADE_FROM) / (FADE_TO - FADE_FROM), 0, 1);
  const leaving = 1 - t * t * (3 - 2 * t);
  return Array.from({ length: stills }, (_, k) => {
    if (k !== from && k !== from + 1) return { opacity: 0, scale: 1 };
    // In legs: a still is back to full size at the next stop, the last one already at its own.
    const left = Math.min(k + 1, last) - (from + travel);
    return { opacity: k === from ? leaving : 1, scale: zoom ** left };
  });
}
