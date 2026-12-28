/**
 * The scroll map is the one thing the stills, the captions and the film all
 * follow. A flat stretch in it is a picture that stops under a moving finger, a
 * change of speed at a stop is a lurch, a jump is a flash, a still under full
 * size shows its edges, and no solid still shows the black behind.
 */
import { describe, expect, it } from 'vitest';

import { STILL_ZOOM } from '../../../packages/website/src/components/pages/home/Flight/useFlight.constants';
import { FLIGHT_STOPS } from '../../../packages/website/src/data/flightStops';
import { flightAt } from '../../../packages/website/src/utils/flightAt';
import { flightStillFrames } from '../../../packages/website/src/utils/flightStillFrames';
import { flightTimeline } from '../../../packages/website/src/utils/flightTimeline';
import { HERO_MEDIA } from '../../../tools/site/heroMediaPlan';

const duration = HERO_MEDIA.outSec - HERO_MEDIA.inSec;
const timeline = flightTimeline(
  FLIGHT_STOPS.map((s) => s.atSec),
  duration,
);
const stills = FLIGHT_STOPS.length;
const framesAt = (p: number) => flightStillFrames(flightAt(timeline, p), stills, STILL_ZOOM);
const STEPS = 4000;

describe('flight timeline', () => {
  it('has one knot per stop and one for the film’s end, from 0 to 1 in order', () => {
    expect(timeline.knots).toHaveLength(FLIGHT_STOPS.length + 1);
    expect(timeline.knots[0]!.at).toBe(0);
    expect(timeline.knots.at(-1)).toMatchObject({ at: 1, sec: duration });
    timeline.knots.slice(1).forEach((knot, i) => {
      expect(knot.at).toBeGreaterThan(timeline.knots[i]!.at);
    });
  });

  it('passes each stop on its own second', () => {
    FLIGHT_STOPS.forEach((stop, i) => {
      const pose = flightAt(timeline, timeline.knots[i]!.at);
      expect(pose.sec).toBeCloseTo(stop.atSec, 9);
    });
    expect(flightAt(timeline, 0)).toEqual({ index: 0, travel: 0, sec: 0 });
    expect(flightAt(timeline, 1)).toEqual({ index: FLIGHT_STOPS.length, travel: 0, sec: duration });
  });

  it('film time rises with every step of scroll: no rest, no jump', () => {
    // An even scrub would move duration / STEPS per step. The slowest stretch is the last
    // leg, where the recording itself is coming to a halt; even there it keeps moving.
    const even = duration / STEPS;
    let last = flightAt(timeline, 0).sec;
    for (let k = 1; k <= STEPS; k++) {
      const { sec } = flightAt(timeline, k / STEPS);
      expect(sec - last).toBeGreaterThan(even * 0.02);
      expect(sec - last).toBeLessThan(even * 4);
      last = sec;
    }
  });

  it('between the first stop and the last, no stretch runs slower than a third of an even scrub', () => {
    const from = Math.ceil(timeline.knots[0]!.at * STEPS) + 40;
    const to = Math.floor(timeline.knots.at(-2)!.at * STEPS) - 40;
    const even = duration / STEPS;
    for (let k = from; k < to; k++) {
      const step = flightAt(timeline, (k + 1) / STEPS).sec - flightAt(timeline, k / STEPS).sec;
      expect(step).toBeGreaterThan(even / 3);
    }
  });

  it('no still is ever under full size, and one is always solid', () => {
    for (let k = 0; k <= STEPS; k++) {
      const frames = framesAt(k / STEPS);
      expect(frames.every((f) => f.scale >= 1)).toBe(true);
      expect(frames.some((f) => f.opacity === 1)).toBe(true);
    }
  });

  it('the first still pulls back from the first step of scroll', () => {
    expect(framesAt(1e-4)[0]!.scale).toBeLessThan(framesAt(0)[0]!.scale);
  });

  it('the last still is at exactly full size from its stop on', () => {
    for (const p of [timeline.knots[stills - 1]!.at, 1]) {
      expect(framesAt(p)[stills - 1]).toEqual({ opacity: 1, scale: 1 });
    }
  });

  it('nothing on screen jumps between scroll steps, stops included', () => {
    // The stills that show, top down (earlier over later), down to the first solid one.
    const shown = (p: number) => {
      const frames = framesAt(p);
      const solid = frames.findIndex((f) => f.opacity === 1);
      return frames.slice(0, solid + 1).map((f, still) => ({ ...f, still }));
    };
    let last = shown(0);
    for (let k = 1; k <= STEPS; k++) {
      const now = shown(k / STEPS);
      for (const still of now.filter((f) => f.opacity > 0)) {
        const before = last[still.still];
        // Absent or clear a step ago: it was under a solid still, or has just faded out.
        if (!before || before.opacity === 0) continue;
        expect(Math.abs(still.opacity - before.opacity)).toBeLessThan(0.02);
        expect(Math.abs(Math.log(still.scale / before.scale))).toBeLessThan(0.001);
      }
      // What was on top is still there, or had all but faded away.
      const top = last.find((f) => f.opacity > 0)!;
      expect(now[top.still]!.opacity).toBeGreaterThan(top.opacity - 0.02);
      last = now;
    }
  });
});
