import { describe, expect, it, vi } from 'vitest';
import { createTrailHighlightSubsystem } from '../../../../src/services/engine/subsystems/trailHighlightSubsystem';

const build = () => createTrailHighlightSubsystem({ requestRender: vi.fn() });

describe('trailHighlightSubsystem', () => {
  it('ramps a listed id up over 100 ms, one ramp when it is listed twice', () => {
    const highlight = build();
    expect(highlight.update([7, 7], 1000).get(7)).toBe(0);
    expect(highlight.update([7, 7], 1050).get(7)).toBeCloseTo(0.5);
    expect(highlight.update([7], 1100).get(7)).toBe(1);
    expect(highlight.isAwake(1100)).toBe(false);
  });

  it('turns back from the current blend when reversed midway, taking 200 ms out', () => {
    const highlight = build();
    highlight.update([7], 0);
    expect(highlight.update([], 50).get(7)).toBeCloseTo(0.5);
    expect(highlight.update([], 150).get(7)).toBeCloseTo(0.25);
  });

  it('fades each id on its own clock and drops one that has faded out', () => {
    const highlight = build();
    highlight.update([7], 0);
    highlight.update([8], 200);
    const midway = highlight.update([8], 300);
    expect([midway.get(7), midway.get(8)]).toEqual([0.5, 1]);
    expect(highlight.isAwake(300)).toBe(true);
    expect([...highlight.update([8], 400).keys()]).toEqual([8]);
    expect(highlight.isAwake(400)).toBe(false);
  });
});
