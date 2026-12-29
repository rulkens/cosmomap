import { describe, expect, it } from 'vitest';
import { poleAxisFadePlanner } from '../../../../../src/layers/body/poleAxes/subsystems/poleAxisFadePlanner';
import { asSceneBodyId } from '../../../../../src/utils/scene/asSceneBodyId';
import type { PassState } from '../../../../../src/@types/engine/frame/PassState';
import type { ReadyFrameContext } from '../../../../../src/@types/engine/frame/ReadyFrameContext';

const MARS = asSceneBodyId('mars');
const EARTH = asSceneBodyId('earth');

function harness() {
  const planner = poleAxisFadePlanner();
  return (nowMs: number, hovered: typeof MARS | null, held: typeof MARS | null = null) =>
    planner.plan({ nowMs } as ReadyFrameContext, [], {
      selection: {
        hover: hovered && { type: 'body', id: hovered },
        held: held && { type: 'body', id: held },
      },
    } as unknown as PassState);
}

describe('poleAxisFadePlanner', () => {
  it('keeps the loop awake until the hovered axis is fully in, then rests', () => {
    const at = harness();
    expect(at(0, MARS)).toMatchObject({ awake: true });
    const mid = at(100, MARS).value.get(MARS)!.blend;
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    const done = at(5000, MARS);
    expect(done.awake).toBe(false);
    expect(done.value.get(MARS)!.blend).toBe(1);
  });

  it('crossfades from one body to the next, then forgets the one left', () => {
    const at = harness();
    at(0, MARS);
    at(5000, MARS);
    at(5000, EARTH);
    const mid = at(5100, EARTH).value;
    expect(mid.get(MARS)!.blend).toBeGreaterThan(0);
    expect(mid.get(MARS)!.blend).toBeLessThan(1);
    expect(mid.get(EARTH)!.blend).toBeGreaterThan(0);
    expect([...at(10_000, EARTH).value.keys()]).toEqual([EARTH]);
  });

  it('leaving mid-fade goes on from where the axis was', () => {
    const at = harness();
    at(0, MARS);
    const before = at(100, MARS).value.get(MARS)!.blend;
    expect(at(100, null).value.get(MARS)!.blend).toBeCloseTo(before, 6);
  });

  it('keeps the axis of a dragged body, whose hover is gone', () => {
    const at = harness();
    at(0, MARS);
    at(5000, MARS);
    at(5001, null, MARS);
    expect(at(9000, null, MARS).value.get(MARS)!.blend).toBe(1);
  });
});
