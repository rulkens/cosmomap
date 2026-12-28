import { fake } from '../../helpers/fake';
/**
 * milkyWayPlanner: syncs the active model, releases the others, and carries its one frame. It is
 * not gated on `settings.milkyWay.enabled`, so re-enabling or switching never draws a stale model.
 */
import { describe, it, expect, vi } from 'vitest';
import { milkyWayPlanner } from '../../../src/layers/milkyWay/frame';
import type { MilkyWayRuntime } from '../../../src/layers/milkyWay/@types/MilkyWayRuntime';
import type { MilkyWayRenderer } from '../../../src/layers/milkyWay/@types/MilkyWayRenderer';
import type { GalaxyFrame } from '../../../src/layers/milkyWay/models/@types/GalaxyFrame';
import type { PassState } from '../../../src/@types/engine/frame/PassState';
import type { ReadyFrameContext } from '../../../src/@types/engine/frame/ReadyFrameContext';
import type { FrameView } from '../../../src/@types/engine/frame/FrameView';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';

const FRAME = fake<GalaxyFrame>({});

function makeModel(pending = false) {
  return {
    sync: vi.fn((_settings: unknown, _eye: Readonly<Vec3>) => ({ pending, frame: FRAME })),
    release: vi.fn(),
    destroy: vi.fn(),
  };
}

function setup(renderer: MilkyWayRenderer, pending = false) {
  const sprites = makeModel(pending);
  const field = makeModel(pending);
  const planner = milkyWayPlanner(fake<MilkyWayRuntime>({ models: { sprites, field } }));
  const settings = { enabled: false, renderer };
  const result = planner.plan(
    {} as ReadyFrameContext,
    // The world origin is the Sun.
    [fake<FrameView>({ drawCamPos: [0, 0, 0] })],
    fake<PassState>({ settings: { milkyWay: settings } }),
    1,
  );
  return { sprites, field, result, settings };
}

describe('milkyWay frame planner', () => {
  it('syncs the active model and releases the other, even while the Milky Way is disabled', () => {
    const v1 = setup('v1');
    expect(v1.sprites.sync).toHaveBeenCalledWith(v1.settings, expect.anything());
    expect(v1.sprites.release).not.toHaveBeenCalled();
    expect(v1.field.release).toHaveBeenCalledTimes(1);
    expect(v1.field.sync).not.toHaveBeenCalled();

    const v2 = setup('v2');
    expect(v2.field.sync).toHaveBeenCalledTimes(1);
    expect(v2.sprites.release).toHaveBeenCalledTimes(1);
    expect(v2.sprites.sync).not.toHaveBeenCalled();
  });

  it('carries the active model’s frame and votes loading while it is pending', () => {
    expect(setup('v2').result).toMatchObject({ value: FRAME, loading: false });
    expect(setup('v2', true).result.loading).toBe(true);
  });

  it('syncs with the eye in the galaxy frame: the Sun sits in the disc plane', () => {
    const eye = setup('v2').field.sync.mock.calls[0]![1];
    // 8.178 kpc of the disc's 17.5, in model units of a 10.5 outer radius.
    expect(Math.hypot(eye[0], eye[2])).toBeCloseTo(4.907, 2);
    expect(Math.abs(eye[1])).toBeLessThan(0.05);
  });
});
