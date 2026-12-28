import { fake } from '../../../../helpers/fake';
/**
 * structureMarkersCosmoPass — the draw gate reads the PLANNED list, the pick
 * gate the renderer's last upload, and both drop out once every category of the
 * pass's own scale is 0. Built over a stub runtime: neither gate touches the GPU.
 */

import { describe, it, expect } from 'vitest';

import { structureMarkersCosmoPass } from '../../../../../src/layers/structure/markers/passes/structureMarkersCosmoPass';
import { structureMarkersPlanner } from '../../../../../src/layers/structure/frame';
import { COSMIC_STRUCTURE_IDS } from '../../../../../src/data/structure/cosmicStructureIds.constants';
import type { CosmicStructureId } from '../../../../../src/@types/data/structure/CosmicStructureId';
import { createFramePlannerResultStore } from '../../../../../src/services/engine/frame/createFramePlannerResultStore';
import type { FrameView } from '../../../../../src/@types/engine/frame/FrameView';
import type { SlabView } from '../../../../../src/@types/engine/frame/SlabView';
import type { EngineState } from '../../../../../src/@types/engine/state/EngineState';
import type { StructureRuntime } from '../../../../../src/layers/structure/@types/StructureRuntime';
import type { StructureMarkerDescriptor } from '../../../../../src/layers/structure/markers/@types/StructureMarkerDescriptor';

const fadeOf = (value: number) =>
  Object.fromEntries(COSMIC_STRUCTURE_IDS.map((id) => [id, value])) as Record<
    CosmicStructureId,
    number
  >;
const COSMIC_LIVE = fadeOf(1);
const NONE_LIVE = fadeOf(0);

const STATE_STUB = {} as EngineState;
const VIEW_STUB = {} as SlabView;

function makeCtx(): FrameView {
  return fake<FrameView>({
    snapshot: { plans: createFramePlannerResultStore() },
  });
}

function passOver(markerCount: number) {
  return structureMarkersCosmoPass(
    fake<StructureRuntime>({ cosmoRenderer: {}, cosmoBatch: { total: markerCount } }),
  );
}

/** Plan `count` markers for `ctx`, the way SCENE's own plan row does. */
function planMarkers(ctx: FrameView, count: number): FrameView {
  const planner = structureMarkersPlanner({} as StructureRuntime, 'cosmicStructure');
  ctx.snapshot.plans.put(planner, ctx, {
    value: Array.from({ length: count }, () => ({}) as StructureMarkerDescriptor),
    awake: false,
    settling: false,
    loading: false,
  });
  return ctx;
}

// The renderer has uploaded nothing: `setMarkers` runs inside `draw`, which
// this gate is what admits, so a gate reading `markerCount()` would be false
// on every frame and the markers would never appear.
const EMPTY_RENDERER_PASS = passOver(0);

describe('structureMarkersPass.enabled', () => {
  it('gates on the PLANNED markers, not on what the renderer last uploaded', () => {
    const ctx = planMarkers(makeCtx(), 3);
    expect(
      EMPTY_RENDERER_PASS.enabled({
        state: STATE_STUB,
        ctx,
        view: VIEW_STUB,
        fade: COSMIC_LIVE,
        sampledDepth: null,
      }),
    ).toBe(true);
  });

  it('an empty planned list leaves the pass plan', () => {
    const ctx = planMarkers(makeCtx(), 0);
    expect(
      EMPTY_RENDERER_PASS.enabled({
        state: STATE_STUB,
        ctx,
        view: VIEW_STUB,
        fade: COSMIC_LIVE,
        sampledDepth: null,
      }),
    ).toBe(false);
  });

  it('disables once its ring has faded out', () => {
    const pass = passOver(3);
    const ctx = planMarkers(makeCtx(), 3);
    expect(
      pass.enabled({
        state: STATE_STUB,
        ctx,
        view: VIEW_STUB,
        fade: COSMIC_LIVE,
        sampledDepth: null,
      }),
    ).toBe(true);
    expect(
      pass.enabled({
        state: STATE_STUB,
        ctx,
        view: VIEW_STUB,
        fade: NONE_LIVE,
        sampledDepth: null,
      }),
    ).toBe(false);
  });
});

describe('structureMarkersPass.pickEnabled', () => {
  // The pick program derives its own context, whose `plans` no plan row has
  // filled — reading the planned list there would throw, so the pick gate
  // reads the renderer's own upload instead.
  it('reads the renderer, never the plan the pick context never ran', () => {
    const ctx = makeCtx();
    expect(
      EMPTY_RENDERER_PASS.pickEnabled!({
        state: STATE_STUB,
        ctx,
        view: VIEW_STUB,
        fade: COSMIC_LIVE,
        sampledDepth: null,
      }),
    ).toBe(false);
    expect(
      passOver(3).pickEnabled!({
        state: STATE_STUB,
        ctx,
        view: VIEW_STUB,
        fade: COSMIC_LIVE,
        sampledDepth: null,
      }),
    ).toBe(true);
    expect(
      passOver(3).pickEnabled!({
        state: STATE_STUB,
        ctx,
        view: VIEW_STUB,
        fade: NONE_LIVE,
        sampledDepth: null,
      }),
    ).toBe(false);
  });
});
