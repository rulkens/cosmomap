import { describe, expect, it } from 'vitest';
import { stepTrailHighlights } from '../../../src/utils/animation/stepTrailHighlights';
import type { TrailHighlight } from '../../../src/@types/animation/TrailHighlight';

const NONE: ReadonlyMap<number, TrailHighlight> = new Map();

describe('stepTrailHighlights', () => {
  it('ramps a listed id up over 100 ms, one ramp when it is listed twice', () => {
    const start = stepTrailHighlights(NONE, [7, 7], 1000);
    expect(start.get(7)!.blend).toBe(0);
    const midway = stepTrailHighlights(start, [7, 7], 1050);
    expect(midway.get(7)!.blend).toBeCloseTo(0.5);
    expect(stepTrailHighlights(midway, [7], 1100).get(7)).toMatchObject({ to: 1, blend: 1 });
  });

  it('turns back from the current blend when reversed midway, taking 200 ms out', () => {
    const start = stepTrailHighlights(NONE, [7], 0);
    const turned = stepTrailHighlights(start, [], 50);
    expect(turned.get(7)!.blend).toBeCloseTo(0.5);
    expect(stepTrailHighlights(turned, [], 150).get(7)!.blend).toBeCloseTo(0.25);
  });

  it('fades each id on its own clock and drops one that has faded out', () => {
    const first = stepTrailHighlights(NONE, [7], 0);
    const swapped = stepTrailHighlights(first, [8], 200);
    const midway = stepTrailHighlights(swapped, [8], 300);
    expect([midway.get(7)!.blend, midway.get(8)!.blend]).toEqual([0.5, 1]);
    expect([...stepTrailHighlights(midway, [8], 400).keys()]).toEqual([8]);
  });
});
