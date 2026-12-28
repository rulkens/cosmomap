import { fake } from '../../../../helpers/fake';
import { describe, it, expect } from 'vitest';

import { milkyWayDrawn } from '../../../../../src/layers/milkyWay/models/utils/milkyWayDrawn';
import { milkyWayPlanner } from '../../../../../src/layers/milkyWay/frame';
import { ZERO_FOCUS } from '../../../../../src/services/engine/subsystems/recedingFocusSubsystem';
import type { GalaxyFrame } from '../../../../../src/layers/milkyWay/models/@types/GalaxyFrame';
import type { FrameView } from '../../../../../src/@types/engine/frame/FrameView';
import type { PassState } from '../../../../../src/@types/engine/frame/PassState';
import type { MilkyWayRuntime } from '../../../../../src/layers/milkyWay/@types/MilkyWayRuntime';

const RUNTIME = fake<MilkyWayRuntime>({});
const PLANNER = milkyWayPlanner(RUNTIME);
const FRAME = fake<GalaxyFrame>({});

// 720-px viewport, 60° fovY; framing the disc from 150 kpc, where it draws at full strength.
function makeCtx(frame: GalaxyFrame | null): FrameView {
  return fake<FrameView>({
    id: 'canvas',
    snapshot: {
      nowMs: 0,
      focusBlend: 0,
      focusPickId: null,
      focus: ZERO_FOCUS,
      plans: { get: () => frame },
    },
    drawCamPos: [0, 0, 0.15],
    drawPxPerRad: 720 / (2 * Math.tan(Math.PI / 6)),
  });
}

function stateWith(disabledPasses: Record<string, boolean>): PassState {
  return fake<PassState>({ settings: { debug: { disabledPasses } } });
}

describe('milkyWayDrawn', () => {
  it('is null when the encode is toggled off, so the composite never adds stale targets', () => {
    const ctx = makeCtx(FRAME);
    expect(milkyWayDrawn(RUNTIME, PLANNER, stateWith({}), ctx, 1)?.frame).toBe(FRAME);
    const off = stateWith({ 'milky-way-encode-compute': true });
    expect(milkyWayDrawn(RUNTIME, PLANNER, off, ctx, 1)).toBeNull();
  });

  it('is null without a frame, and where the disc is faded out', () => {
    expect(milkyWayDrawn(RUNTIME, PLANNER, stateWith({}), makeCtx(null), 1)).toBeNull();
    expect(milkyWayDrawn(RUNTIME, PLANNER, stateWith({}), makeCtx(FRAME), 0)).toBeNull();
  });
});
