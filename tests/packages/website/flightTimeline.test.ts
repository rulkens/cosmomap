/**
 * The scroll map is the one thing the stills, the captions and the film all
 * follow. A flat stretch in it is a picture that stops under a moving finger, a
 * change of speed at a stop is a lurch, a jump is a flash, and a see-through
 * next still under the leaving one is a double exposure.
 */
import { describe, expect, it } from 'vitest';

import { FLIGHT_CUTOUTS } from '../../../packages/website/src/data/flightCutouts';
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
const cutouts = FLIGHT_STOPS.map((s) => s.id in FLIGHT_CUTOUTS.scale);
const framesAt = (p: number) => flightStillFrames(flightAt(timeline, p), timeline, cutouts);
// The leg a scroll fraction lies in, between two stops.
const legAt = (p: number) => Math.min(flightAt(timeline, p).index, stills - 1);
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

  it('the next still lies solid under the leaving one at every point of a leg', () => {
    for (let k = 0; k <= STEPS; k++) {
      const from = legAt(k / STEPS);
      if (from + 1 === stills) continue;
      const frames = framesAt(k / STEPS);
      expect(frames[from + 1]!.opacity).toBe(1);
      expect(frames[from + 1]!.scale).toBeGreaterThanOrEqual(1);
      // A shrunk picture's straight edges are inside the stage: by the time they show, its rim is in.
      if (frames[from]!.scale < 0.9) expect(frames[from]!.feather).toBeGreaterThan(0.99);
    }
  });

  // The last still settles into the arrival, so the last leg between stops is its own case.
  it('the picture pulls back with every step of scroll, on screen at once, never at rest', () => {
    for (let from = 0; from + 1 < stills; from++) {
      const start = timeline.knots[from]!.at;
      const width = timeline.knots[from + 1]!.at - start;
      const at = (u: number) => framesAt(start + width * u)[from]!.scale;
      expect(at(0.1), `leg ${from}`).toBeLessThan(0.93);
      expect(at(0.2), `leg ${from}`).toBeLessThan(0.82);
    }
    const rest = timeline.knots[stills - 1]!.at;
    for (let k = 0; (k + 1) / STEPS < rest; k++) {
      const from = legAt(k / STEPS);
      if (legAt((k + 1) / STEPS) !== from) continue;
      for (const still of [from, from + 1]) {
        // The last still slows into its stop, so only the leaving one is held to the floor.
        const fall =
          Math.log(framesAt(k / STEPS)[still]!.scale) -
          Math.log(framesAt((k + 1) / STEPS)[still]!.scale);
        const floor = still === from ? 1.5 / STEPS : 0;
        expect(fall, `still ${still} at ${k / STEPS}`).toBeGreaterThan(floor);
      }
    }
  });

  it('a picture passes through a stop without a change of speed', () => {
    const step = 1e-7;
    const speed = (p: number, still: number): number =>
      Math.log(framesAt(p)[still]!.scale / framesAt(p + step)[still]!.scale) / step;
    for (let stop = 1; stop + 1 < stills; stop++) {
      const at = timeline.knots[stop]!.at;
      expect(speed(at, stop) / speed(at - 2 * step, stop), `stop ${stop}`).toBeCloseTo(1, 2);
    }
  });

  it('the picture on screen never jumps between scroll steps', () => {
    // The pictures that show, top down, each still over its cut-out: a full-bleed solid still hides the rest.
    const shown = (p: number) => {
      const out = [];
      for (const [still, frame] of framesAt(p).entries()) {
        if (frame.opacity > 0) out.push({ ...frame, layer: `still ${still}` });
        if (frame.opacity === 1 && frame.scale >= 1 && frame.feather === 0) break;
        if (frame.cutout > 0)
          out.push({ ...frame, opacity: frame.cutout, layer: `cutout ${still}` });
      }
      return out;
    };
    let last = shown(0);
    for (let k = 1; k <= STEPS; k++) {
      const now = shown(k / STEPS);
      for (const layer of now) {
        const before = last.find((f) => f.layer === layer.layer);
        // A layer that comes into view was hidden under a solid one, or is still all but clear.
        if (!before) continue;
        expect(Math.abs(layer.opacity - before.opacity)).toBeLessThan(0.02);
        expect(Math.abs(Math.log(layer.scale / before.scale))).toBeLessThan(0.03);
      }
      expect(last.some((f) => f.layer === now[0]!.layer)).toBe(true);
      last = now;
    }
  });

  it('each still is alone and full-bleed at its own stop', () => {
    FLIGHT_STOPS.forEach((_, i) => {
      const frames = framesAt(timeline.knots[i]!.at);
      expect(frames.slice(0, i).every((f) => f.opacity === 0 && f.cutout === 0)).toBe(true);
      expect(frames[i]).toMatchObject({ opacity: 1, scale: 1, feather: 0 });
    });
  });
});
