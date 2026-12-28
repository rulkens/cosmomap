import { fake } from '../../../../helpers/fake';
/**
 * milkyWayPass — the active model's composite, plus the one registry row whose pick set is
 * NARROWER than its draw set. Its hit target is a disc sized from the
 * galaxy's physical radius, so the footprint grows without bound as the
 * camera closes; with the pick fold being SLAB-ordered (any NEAR0 hit beats
 * every COSMO one regardless of depth), a screen-filling backdrop would
 * swallow every click made from inside the disc.
 */

import { describe, it, expect, vi } from 'vitest';

import { milkyWayPass } from '../../../../../src/layers/milkyWay/models/passes/milkyWayPass';
import {
  MILKY_WAY_FADE_FULL_PX,
  MILKY_WAY_FADE_GONE_PX,
} from '../../../../../src/services/engine/galaxyGenerator/v1/milkyWayCalibration';
import { MILKY_WAY_RADIUS_MPC } from '../../../../../src/data/milkyWay/milkyWayRadiusMpc';
import { MILKY_WAY_CENTER_WORLD } from '../../../../../src/data/milkyWay/galacticCenter';
import { RECEDE_ALL_FOCUS_SPHERE } from '../../../../../src/data/selection/recedeAllFocusSphere';
import { milkyWayPlanner } from '../../../../../src/layers/milkyWay/frame';
import { EXTINCTION_TARGET_ID } from '../../../../../src/data/rendering/extinctionTarget.constants';
import type { GalaxyFrame } from '../../../../../src/layers/milkyWay/models/@types/GalaxyFrame';
import type { PassState } from '../../../../../src/@types/engine/frame/PassState';
import { ZERO_FOCUS } from '../../../../../src/services/engine/subsystems/recedingFocusSubsystem';
import type { FocusUniformsValue } from '../../../../../src/@types/rendering/FocusUniformsValue';

import type { FrameView } from '../../../../../src/@types/engine/frame/FrameView';
import type { EngineState } from '../../../../../src/@types/engine/state/EngineState';
import type { SlabView } from '../../../../../src/@types/engine/frame/SlabView';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import type { MilkyWayRuntime } from '../../../../../src/layers/milkyWay/@types/MilkyWayRuntime';

const extinctedDraw = vi.hoisted(() => vi.fn());
const plainDraw = vi.hoisted(() => vi.fn());
vi.mock(
  '../../../../../src/services/gpu/renderers/upsample/render/draw/drawExtinctedUpsample',
  () => ({ drawExtinctedUpsample: extinctedDraw }),
);
vi.mock('../../../../../src/services/gpu/renderers/upsample/render/draw/drawUpsample', () => ({
  drawUpsample: plainDraw,
}));

// Neither `enabled` nor `pickEnabled` reads `view` — both derive their answer
// from ctx/state alone — so an opaque stub satisfies the 3-arg signature.
const VIEW_STUB = fake<SlabView>({});

// The gates never touch the runtime — only `draw`/`drawPick` read its renderers — so an opaque
// stub suffices.
const RUNTIME = fake<MilkyWayRuntime>({});
const PASS = milkyWayPass(RUNTIME, milkyWayPlanner(RUNTIME));
const FRAME = fake<GalaxyFrame>({});

// Fully faded in (the handed value is 1), so both gates reduce to camera distance.
// The value is a MULTIPLIER in `deriveMilkyWayAlpha`: 0 makes every case vacuously
// unpickable.
const STATE = fake<EngineState>({
  settings: { milkyWay: { enabled: true }, debug: { disabledPasses: {} } },
});

// 720-px viewport, 60° fovY, tangent-exact.
const MW_PX_PER_RAD = 720 / (2 * Math.tan(Math.PI / 3 / 2));

function makeCtx(
  camPos: Readonly<Vec3>,
  focus: FocusUniformsValue = ZERO_FOCUS,
  frame: GalaxyFrame | null = FRAME,
): FrameView {
  return fake<FrameView>({
    id: 'canvas',
    snapshot: {
      nowMs: 0,
      focusBlend: focus.blend,
      focusPickId: null,
      focus,
      plans: { get: () => frame },
    },
    cam: { distance: Math.hypot(...camPos) },
    drawCamPos: camPos,
    drawPxPerRad: MW_PX_PER_RAD,
    canvasSize: { width: 1280, height: 720 },
  });
}

describe('milkyWayPass pick vs draw', () => {
  it('a focus sphere that leaves the disc outside takes it out of the pick, not the draw', () => {
    const outside = [0, 0, 0.15] as const satisfies Vec3;
    const recedeAll = makeCtx(outside, { ...RECEDE_ALL_FOCUS_SPHERE, blend: 1 });
    expect(
      PASS.enabled({ state: STATE, ctx: recedeAll, view: VIEW_STUB, fade: 1, sampledDepth: null }),
    ).toBe(true);
    expect(
      PASS.pickEnabled!({
        state: STATE,
        ctx: recedeAll,
        view: VIEW_STUB,
        fade: 1,
        sampledDepth: null,
      }),
    ).toBe(false);

    // A sphere holding the Galactic Centre leaves it a target.
    const holding = {
      center: MILKY_WAY_CENTER_WORLD,
      apparentRadiusMpc: 1,
      physicalRadiusMpc: 0.5,
    };
    const inside = makeCtx(outside, { ...holding, blend: 1 });
    expect(
      PASS.pickEnabled!({
        state: STATE,
        ctx: inside,
        view: VIEW_STUB,
        fade: 1,
        sampledDepth: null,
      }),
    ).toBe(true);
  });

  it('keeps drawing but stops taking clicks once the camera is inside the disc', () => {
    // Well inside the impostor: the disc is DRAWN at full strength here.
    const inside = makeCtx([0, 0, 0.02]);
    expect(
      PASS.enabled({ state: STATE, ctx: inside, view: VIEW_STUB, fade: 1, sampledDepth: null }),
    ).toBe(true);
    expect(
      PASS.pickEnabled!({
        state: STATE,
        ctx: inside,
        view: VIEW_STUB,
        fade: 1,
        sampledDepth: null,
      }),
    ).toBe(false);

    // Framing the galaxy from outside: draw and pick agree again.
    const outside = makeCtx([0, 0, 0.15]);
    expect(
      PASS.enabled({ state: STATE, ctx: outside, view: VIEW_STUB, fade: 1, sampledDepth: null }),
    ).toBe(true);
    expect(
      PASS.pickEnabled!({
        state: STATE,
        ctx: outside,
        view: VIEW_STUB,
        fade: 1,
        sampledDepth: null,
      }),
    ).toBe(true);
  });

  it('stays unpickable wherever the disc is invisible', () => {
    // `pickEnabled` composes over the cloud's alpha rather than restating its terms, so
    // an invisible disc cannot come back as a click target. A dissolved disc is handed 0
    // (the distance bands are core's).
    const outside = makeCtx([0, 0, 0.15]);
    expect(
      PASS.enabled({ state: STATE, ctx: outside, view: VIEW_STUB, fade: 0, sampledDepth: null }),
    ).toBe(false);
    expect(
      PASS.pickEnabled!({
        state: STATE,
        ctx: outside,
        view: VIEW_STUB,
        fade: 0,
        sampledDepth: null,
      }),
    ).toBe(false);
  });

  it('with no frame there is nothing to composite, but the impostor still picks', () => {
    const outside = makeCtx([0, 0, 0.15], ZERO_FOCUS, null);
    expect(
      PASS.enabled({ state: STATE, ctx: outside, view: VIEW_STUB, fade: 1, sampledDepth: null }),
    ).toBe(false);
    expect(
      PASS.pickEnabled!({
        state: STATE,
        ctx: outside,
        view: VIEW_STUB,
        fade: 1,
        sampledDepth: null,
      }),
    ).toBe(true);
  });
});

// Fade-band camera distances derived from the calibration knobs. Inverting
// apparentDiameterPx: the disc (diameter 2·R) spans exactly `px` on screen
// at distance 2·R·pxPerRad / px.
const MW_FULL_DIST_MPC = (2 * MILKY_WAY_RADIUS_MPC * MW_PX_PER_RAD) / MILKY_WAY_FADE_FULL_PX;
const MW_GONE_DIST_MPC = (2 * MILKY_WAY_RADIUS_MPC * MW_PX_PER_RAD) / MILKY_WAY_FADE_GONE_PX;

describe('milkyWayPass.enabled — apparent-size band', () => {
  it('returns true when the disc is above the FULL apparent size', () => {
    // Half the FULL-threshold distance → apparent diameter is twice
    // MILKY_WAY_FADE_FULL_PX, safely full-alpha. Both gates pass.
    const ctx = makeCtx([0, 0, MW_FULL_DIST_MPC / 2]);
    expect(PASS.enabled({ state: STATE, ctx, view: VIEW_STUB, fade: 1, sampledDepth: null })).toBe(
      true,
    );
  });

  it('returns false once the disc shrinks past the GONE apparent size (no empty render pass)', () => {
    // Twice the GONE-threshold distance → apparent diameter is half
    // MILKY_WAY_FADE_GONE_PX, safely past the band → alpha 0. Gating in
    // `enabled` (not just `draw`) skips the empty beginRenderPass +
    // timestamp-write on the split-encoder path.
    const ctx = makeCtx([MW_GONE_DIST_MPC * 2, 0, 0]);
    expect(PASS.enabled({ state: STATE, ctx, view: VIEW_STUB, fade: 1, sampledDepth: null })).toBe(
      false,
    );
  });
});

describe('milkyWayPass composite', () => {
  const target = {} as GPUTextureView;
  const frame: GalaxyFrame = {
    encode: () => {},
    composite: (_pass, _view, add) => add(target),
  };
  const ctx = fake<FrameView>({
    ...makeCtx([0, 0, 0.15], ZERO_FOCUS, frame),
    cam: { position: [0, 0, 0.15], target: [0, 0, 0], yaw: 0, pitch: 0, distance: 0.15 },
    frustum: { tanUp: 0.5, tanDown: -0.5, tanLeft: -1, tanRight: 1 },
    slabs: [{ vp: new Float64Array(16) }],
  });
  const state = fake<PassState>({
    settings: { extinction: { rv: 3.6, redness: 1 }, debug: { disabledPasses: {} } },
  });
  const pass = {} as GPURenderPassEncoder;
  const renderers = { extinctedUpsample: {}, upsample: {} };

  function draw(row: GPUTextureView | null) {
    extinctedDraw.mockClear();
    plainDraw.mockClear();
    PASS.draw({
      pass,
      ctx,
      state,
      renderers,
      fade: 1,
      sampled: { [EXTINCTION_TARGET_ID]: row },
    } as never);
  }

  it('adds each target through the extincted upsample with this view’s row', () => {
    const row = {} as GPUTextureView;
    draw(row);

    expect(extinctedDraw).toHaveBeenCalledWith(pass, renderers.extinctedUpsample, target, {
      row,
      kRgb: expect.any(Array),
    });
    expect(plainDraw).not.toHaveBeenCalled();
  });

  it('adds it through the plain upsample, with no extinction, where the dust drew no row', () => {
    draw(null);

    expect(plainDraw).toHaveBeenCalledWith(pass, renderers.upsample, target);
    expect(extinctedDraw).not.toHaveBeenCalled();
  });
});
