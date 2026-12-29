import { describe, expect, it } from 'vitest';
import { stepFadeRamps } from '../../../src/utils/animation/stepFadeRamps';
import type { FadeRamp } from '../../../src/@types/animation/FadeRamp';

const NONE: ReadonlyMap<number, FadeRamp> = new Map();
const FADE_MS = { in: 100, out: 200 };

describe('stepTrailHighlights', () => {
  it('ramps a listed id up over 100 ms, one ramp when it is listed twice', () => {
    const start = stepFadeRamps(NONE, [7, 7], FADE_MS, 1000);
    expect(start.get(7)!.blend).toBe(0);
    const midway = stepFadeRamps(start, [7, 7], FADE_MS, 1050);
    expect(midway.get(7)!.blend).toBeCloseTo(0.5);
    expect(stepFadeRamps(midway, [7], FADE_MS, 1100).get(7)).toMatchObject({ to: 1, blend: 1 });
  });

  it('turns back from the current blend when reversed midway, taking 200 ms out', () => {
    const start = stepFadeRamps(NONE, [7], FADE_MS, 0);
    const turned = stepFadeRamps(start, [], FADE_MS, 50);
    expect(turned.get(7)!.blend).toBeCloseTo(0.5);
    expect(stepFadeRamps(turned, [], FADE_MS, 150).get(7)!.blend).toBeCloseTo(0.25);
  });

  it('fades each id on its own clock and drops one that has faded out', () => {
    const first = stepFadeRamps(NONE, [7], FADE_MS, 0);
    const swapped = stepFadeRamps(first, [8], FADE_MS, 200);
    const midway = stepFadeRamps(swapped, [8], FADE_MS, 300);
    expect([midway.get(7)!.blend, midway.get(8)!.blend]).toEqual([0.5, 1]);
    expect([...stepFadeRamps(midway, [8], FADE_MS, 400).keys()]).toEqual([8]);
  });
});
