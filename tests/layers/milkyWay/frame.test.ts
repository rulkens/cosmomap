import { fake } from '../../helpers/fake';
/**
 * milkyWayPlanner — reconciles the cloud against the live `starCount` every
 * plan while v1 is the renderer, not gated on `settings.milkyWay.enabled`, so
 * re-enabling or switching to v1 never draws a stale cloud; carries the
 * field's one plan.
 */
import { DEFAULT_FILM } from '../../../src/data/film/filmDefaults';
import { describe, it, expect, vi } from 'vitest';
import { reconcileMilkyWayCloud } from '../../../src/layers/milkyWay/cloud/utils/reconcileMilkyWayCloud';
import { milkyWayPlanner } from '../../../src/layers/milkyWay/frame';
import { FIELD_MODEL_ROW } from '../../../src/layers/milkyWay/field/data/fieldModelRow.constants';
import { MAP_MODEL_ROW } from '../../../src/layers/milkyWay/field/mapModel/data/mapModelRow.constants';
import type { MilkyWayRuntime } from '../../../src/layers/milkyWay/@types/MilkyWayRuntime';
import type { MilkyWayRenderer } from '../../../src/layers/milkyWay/@types/MilkyWayRenderer';
import type { FieldFramePlan } from '../../../src/layers/milkyWay/field/@types/FieldFramePlan';
import type { PassState } from '../../../src/@types/engine/frame/PassState';
import type { ReadyFrameContext } from '../../../src/@types/engine/frame/ReadyFrameContext';
import type { FrameView } from '../../../src/@types/engine/frame/FrameView';
import { fieldDrawable } from '../../../src/layers/milkyWay/field/stages/utils/fieldDrawable';
import { planField } from '../../../src/layers/milkyWay/field/utils/planField';
import { syncField } from '../../../src/layers/milkyWay/field/stages/utils/syncField';
import type { FieldHostTuning } from '../../../src/layers/milkyWay/field/host/@types/FieldHostTuning';
import type { MapHostTuning } from '../../../src/layers/milkyWay/field/host/@types/MapHostTuning';
import { milkyWayInverseModelCached } from '../../../src/layers/milkyWay/cloud/render/milkyWayInverseModelCached';

const PLAN: FieldFramePlan = {
  encodes: ['dustMap', 'field'],
  composites: ['field'],
  youngDiscFade: 1,
};

const TUNING = { model: 'field', render: {} } as FieldHostTuning;
const MAP_TUNING = { model: 'map', render: {} } as MapHostTuning;
const INPUT = { seed: 1 };
const SLOT = { current: () => COMMITTED };
const COMMITTED = {
  input: INPUT,
  model: {
    fieldPack: { counts: { emission: 0, dust: 0 } },
    hiiPack: { packed: new Float32Array() },
  },
  seq: 1,
};

vi.mock('../../../src/layers/milkyWay/field/stages/utils/syncField', () => ({
  syncField: vi.fn(() => ({ pending: false, rebuilt: {} })),
}));
vi.mock('../../../src/layers/milkyWay/field/mapModel/frame/utils/mapDrawable', () => ({
  mapDrawable: () => true,
}));
vi.mock('../../../src/layers/milkyWay/field/mapModel/utils/syncMap', () => ({
  syncMap: () => ({ pending: false, rebuilt: {} }),
}));
vi.mock('../../../src/layers/milkyWay/field/mapModel/frame/utils/planMap', () => ({
  planMap: () => PLAN,
}));
vi.mock('../../../src/layers/milkyWay/field/stages/utils/fieldDrawable', () => ({
  fieldDrawable: vi.fn(() => true),
}));
vi.mock('../../../src/layers/milkyWay/field/utils/planField', () => ({
  planField: vi.fn(() => PLAN),
}));

function makeRuntime(cloudPending = false) {
  return fake<MilkyWayRuntime>({
    cloud: { inFlight: cloudPending },
    fieldHost: {
      rig: { map: { current: null } },
      field: { active: false, committed: COMMITTED },
      map: {
        row: MAP_MODEL_ROW,
        patches: { resume: () => {} },
        state: {
          column: { lastRequest: () => null },
          committed: null,
          dustWindow: { pending: false },
        },
      },
      modelSlot: SLOT,
    },
    fieldTuningFor: () => TUNING,
    fieldInverseModel: milkyWayInverseModelCached(),
    requestRender: () => {},
  });
}

function stateStub(enabled: boolean, starCount: number, renderer: MilkyWayRenderer = 'v1') {
  return fake<PassState>({
    settings: {
      milkyWay: { enabled, renderer, cloud: { starCount }, field: { dust: true } },
      film: DEFAULT_FILM,
    },
  });
}

const snapshotStub = {} as ReadyFrameContext;
// The world origin is the Sun.
const viewsStub = [fake<FrameView>({ drawCamPos: [0, 0, 0] })];

vi.mock('../../../src/layers/milkyWay/cloud/utils/reconcileMilkyWayCloud', () => ({
  reconcileMilkyWayCloud: vi.fn(),
}));
const reconcile = vi.mocked(reconcileMilkyWayCloud);
// The count is the third argument; the renderer and record are the runtime's own.
const countsAsked = () => reconcile.mock.calls.map((c) => c[2]);

describe('milkyWay frame planner', () => {
  it('generates the v1 cloud only while v1 is the renderer', () => {
    reconcile.mockClear();
    const runtime = makeRuntime();
    const planner = milkyWayPlanner(runtime);
    planner.plan(snapshotStub, viewsStub, stateStub(true, 1, 'v2'), 1);
    expect(reconcile).not.toHaveBeenCalled();
    planner.plan(snapshotStub, viewsStub, stateStub(true, 7, 'v1'), 1);
    expect(countsAsked()).toEqual([7]);
  });

  it('votes loading while the cloud waits on its generation pipelines', () => {
    const runtime = makeRuntime(true);
    const result = milkyWayPlanner(runtime).plan(
      snapshotStub,
      viewsStub,
      stateStub(true, 1, 'v1'),
      1,
    );
    expect(result.loading).toBe(true);
  });

  it('reconciles even while the Milky Way is disabled', () => {
    reconcile.mockClear();
    const runtime = makeRuntime();
    const state = stateStub(false, 100000);
    milkyWayPlanner(runtime).plan(snapshotStub, viewsStub, state, 1);
    expect(countsAsked()).toEqual([100000]);
  });

  it('the planner value carries the tuning, input and plan only while the field part is on and drawable', () => {
    const planner = milkyWayPlanner(makeRuntime());
    vi.mocked(syncField).mockClear();
    expect(planner.plan(snapshotStub, viewsStub, stateStub(true, 1, 'v1'), 1).value).toBeNull();
    expect(syncField).not.toHaveBeenCalled();
    expect(planner.plan(snapshotStub, viewsStub, stateStub(true, 1, 'v2'), 1).value).toEqual({
      tuning: TUNING,
      plan: PLAN,
    });
    vi.mocked(fieldDrawable).mockReturnValueOnce(false);
    expect(planner.plan(snapshotStub, viewsStub, stateStub(true, 1, 'v2'), 1).value).toBeNull();
  });

  it('votes loading while the field compiles or bakes', () => {
    vi.mocked(syncField).mockReturnValueOnce({ pending: true, rebuilt: {} });
    const result = milkyWayPlanner(makeRuntime()).plan(
      snapshotStub,
      viewsStub,
      stateStub(true, 1, 'v2'),
      1,
    );
    expect(result.loading).toBe(true);
  });

  it('votes loading while the near-camera dust window is still baking', () => {
    const runtime = { ...makeRuntime(), fieldTuningFor: () => MAP_TUNING };
    runtime.fieldHost.map!.state.dustWindow.pending = true;
    const result = milkyWayPlanner(runtime).plan(
      snapshotStub,
      viewsStub,
      stateStub(true, 1, 'v2'),
      1,
    );
    expect(result.loading).toBe(true);
  });

  it('plans with the eye in the galaxy frame: the Sun sits in the disc plane', () => {
    vi.mocked(planField).mockClear();
    milkyWayPlanner(makeRuntime()).plan(snapshotStub, viewsStub, stateStub(true, 1, 'v2'), 1);
    const eye = vi.mocked(planField).mock.calls[0]![3];
    // 8.178 kpc of the disc's 17.5, in model units of a 10.5 outer radius.
    expect(Math.hypot(eye[0], eye[2])).toBeCloseTo(4.907, 2);
    expect(Math.abs(eye[1])).toBeLessThan(0.05);
  });

  it('does no work for a hidden model', () => {
    const map = vi.spyOn(MAP_MODEL_ROW, 'sync');
    const field = vi.spyOn(FIELD_MODEL_ROW, 'sync');
    const runtime = {
      ...makeRuntime(),
      fieldTuningFor: () => MAP_TUNING,
    } as unknown as MilkyWayRuntime;
    milkyWayPlanner(runtime).plan(snapshotStub, viewsStub, stateStub(true, 1, 'v2'), 1);
    expect(map).toHaveBeenCalledOnce();
    expect(field).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('releases every model once when the field goes away', () => {
    const map = vi.spyOn(MAP_MODEL_ROW, 'release');
    const field = vi.spyOn(FIELD_MODEL_ROW, 'release');
    milkyWayPlanner(makeRuntime()).plan(snapshotStub, viewsStub, stateStub(true, 1, 'v1'), 1);
    expect(map).toHaveBeenCalledOnce();
    expect(field).toHaveBeenCalledOnce();
    vi.restoreAllMocks();
  });
});
