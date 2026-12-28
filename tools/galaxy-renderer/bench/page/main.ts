/**
 * The bench's page: the workbench's engine on a bare canvas, no React, no rAF loop. Defaults are
 * merged HERE, from this page's own imports, so an edited default takes effect on reload.
 * Lives on `window.bench` for `server.ts`; `__probeEngine` is what the perf page function reads.
 */
import { MAP_VIEW_BLOOM } from '../../src/data/mapViewBloom.constants';
import type { BenchPageApi } from '../../@types/bench/BenchPageApi';
import type { BenchState } from '../../@types/bench/BenchState';
import type { ViewPose } from '../../@types/engine/ViewPose';
import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import type { GalaxyFieldTuning } from '../../../../src/layers/milkyWay/field/mixture/@types/GalaxyFieldTuning';
import { createGalaxyEngine } from '../../src/engine/createGalaxyEngine';
import { createGalaxyStore } from '../../src/state/createStore';
import { connectEngineBridge } from '../../src/state/engineBridge';
import { withoutSpriteDust } from '../../src/state/document/withoutSpriteDust';
import { openGalaxyDocument } from '../../src/state/document/openGalaxyDocument';
import { mapRenderOf } from '../../src/state/document/mapRenderOf';
import { renderForEngine } from '../../src/state/document/renderForEngine';
import type { RenderSettings } from '../../@types/engine/RenderSettings';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import { DEFAULT_GALAXY_PARAMS } from '../../src/data/defaultGalaxyParams';
import { DEFAULT_RENDER_SETTINGS } from '../../src/data/defaultRenderSettings';
import { DEFAULT_LOD_SETTINGS } from '../../src/data/defaultLodSettings';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../../../src/layers/milkyWay/field/mixture/utils/galaxyFieldMixture';
import { FRAME_MS_PAGE_FUNCTION } from '../../perf/frameMsPageFunction';
import { mergeTuning } from '../utils/mergeTuning';
import { isBlackFrame } from '../utils/isBlackFrame';
import { handBenchDocument } from './handBenchDocument';
import { galaxyMapsFileNameOf } from '../../../../src/layers/milkyWay/document/utils/maps/galaxyMapsFileNameOf';
import { parseGalaxyDocument } from '../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';

// A preset's dust network is built over frames: most of a minute on a loaded machine.
const SETTLE_TIMEOUT_MS = 180_000;
const SWEEP_TIMED_FRAMES = 30;
/** The perf harness's window, in CSS px at the context's dpr 2. */
const PERF_SIZE = [1400, 900] as const;

const canvas = document.getElementById('view') as HTMLCanvasElement;
const engine = await createGalaxyEngine(canvas, { autoRotate: false, manualFrames: true });
Object.assign(window, { __probeEngine: engine });

let render = { ...DEFAULT_RENDER_SETTINGS, ...DEFAULT_LOD_SETTINGS };
/** JSON of what the engine was last handed per key: an unchanged key keeps its identity, so no rebuild. */
const sent = new Map<string, string>();
let appliedMap: string | null = null;
let look: GalaxyLook;
/** The `preset` the engine holds; undefined before the first. */
let handed: string | null | undefined;

const changed = (key: string, value: unknown): boolean => {
  const json = JSON.stringify(value);
  if (sent.get(key) === json) return false;
  sent.set(key, json);
  return true;
};

const nap = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function settle(): Promise<void> {
  const deadline = performance.now() + SETTLE_TIMEOUT_MS;
  do {
    engine.step();
    await engine.bench.drain();
    await nap(2);
    if (performance.now() > deadline) throw new Error('the scene did not settle');
  } while (!engine.bench.settled());
}

async function resize(width: number, height: number): Promise<void> {
  const want = [width * devicePixelRatio, height * devicePixelRatio];
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  while (canvas.width !== want[0] || canvas.height !== want[1]) await nap(4);
}

async function show(pose: ViewPose, size: number): Promise<void> {
  await resize(size / devicePixelRatio, size / devicePixelRatio);
  engine.setView(pose, true);
  await settle();
}

async function upload(key: string, data: ArrayBufferView): Promise<void> {
  const body = new Blob([data as Uint8Array<ArrayBuffer>]);
  const reply = await fetch(`/__bench/blob/${encodeURIComponent(key)}`, { method: 'POST', body });
  if (!reply.ok) throw new Error(`upload ${key}: ${reply.status}`);
}

async function apply(state: BenchState): Promise<number> {
  const start = performance.now();
  if (state.preset !== handed) {
    const json = state.preset && (await (await benchFile(state.preset)).text());
    const packed = json ? await benchMaps(json, state.preset!) : null;
    look = await handBenchDocument(engine, json, packed);
    handed = state.preset;
  }

  const model = state.render.model ?? DEFAULT_RENDER_SETTINGS.model;
  render = {
    ...DEFAULT_RENDER_SETTINGS,
    ...DEFAULT_LOD_SETTINGS,
    ...(model === 'map' && { ...mapRenderOf(look.map), ...MAP_VIEW_BLOOM }),
    ...state.render,
  };
  engine.setRender(render);

  const tuning = mergeTuning<GalaxyFieldTuning>(DEFAULT_GALAXY_FIELD_TUNING, state.tuning);
  const patch = Object.entries(tuning).filter(([key, value]) => changed(`tuning.${key}`, value));
  // An optional key the new state leaves out (a guide) is cleared, not inherited.
  for (const key of sent.keys()) {
    const name = key.startsWith('tuning.') ? key.slice('tuning.'.length) : '';
    if (name && !(name in tuning) && changed(key, null)) patch.push([name, undefined as never]);
  }
  if (patch.length > 0) {
    engine.setFieldTuning(Object.fromEntries(patch) as Partial<GalaxyFieldTuning>);
  }

  // Sprite dust off, as a new document has it.
  const galaxy = withoutSpriteDust(mergeTuning<GalaxyParams>(DEFAULT_GALAXY_PARAMS, state.galaxy));
  if (changed('galaxy', galaxy)) await engine.setParams(galaxy);

  if (state.map !== appliedMap) {
    const bytes = state.map ? await (await benchFile(state.map)).arrayBuffer() : null;
    engine.bench.substituteIsmMap(bytes && new Float32Array(bytes));
    appliedMap = state.map;
  }
  await settle();
  return performance.now() - start;
}

/** A time is only worth reporting over a frame that shows something. */
async function assertLit(): Promise<void> {
  const { data } = await engine.grab(64);
  if (isBlackFrame(data)) throw new Error('the frame at this pose is black: nothing was timed');
}

async function benchFile(path: string): Promise<Response> {
  const reply = await fetch(`/__bench/map?path=${encodeURIComponent(path)}`);
  if (!reply.ok) throw new Error(`no file at ${path}`);
  return reply;
}

/** The maps file the document `json`, read from `path`, names; null for none. */
async function benchMaps(json: string, path: string): Promise<Uint8Array | null> {
  const name = galaxyMapsFileNameOf(json);
  if (name === null) return null;
  const reply = await benchFile(path.replace(/[^/]*$/, name));
  return new Uint8Array(await reply.arrayBuffer());
}

async function grab(name: string, pose: ViewPose, size: number): Promise<void> {
  await show(pose, size);
  const { data } = await engine.grab(size);
  await upload(name, data);
}

let opened: ReturnType<typeof createGalaxyStore> | null = null;

/** The workbench's own way in: a store, the bridge to the engine, and the document loader. */
async function preset(json: string, path: string): Promise<void> {
  const store = (opened = createGalaxyStore());
  let built = Promise.resolve();
  const setParams = (params: GalaxyParams): Promise<void> => (built = engine.setParams(params));
  connectEngineBridge(store, { ...engine, setParams });
  const document = await parseGalaxyDocument(json, await benchMaps(json, path));
  openGalaxyDocument(document, store.dispatch);
  // The bridge insets for panels this page does not have.
  engine.setInsets(0, 0);
  engine.setAutoRotate(false);
  await built;
}

const api: BenchPageApi = {
  apply,
  preset,
  async patchRender(patch: Partial<RenderSettings>) {
    engine.setRender({ ...renderForEngine(opened!.getState()), ...patch });
  },
  async shots(poses, size) {
    for (const { name, pose } of poses) await grab(name, pose, size);
  },
  async sequence(poses, size, settled) {
    await show(poses[0]!.pose, size);
    for (const { name, pose } of poses) {
      if (settled) await show(pose, size);
      else engine.setView(pose, true);
      const { data } = await engine.grab(size);
      await upload(name, data);
    }
  },
  async sweepStep(name, pose, size) {
    await grab(name, pose, size);
    const dust = await engine.bench.readDustMap();
    await upload(`${name}.dust`, dust.data);
    const start = performance.now();
    for (let i = 0; i < SWEEP_TIMED_FRAMES; i++) engine.step();
    await engine.bench.drain();
    const elapsed = performance.now() - start;
    await assertLit();
    return {
      frameMs: elapsed / SWEEP_TIMED_FRAMES,
      dustWidth: dust.width,
      dustHeight: dust.height,
    };
  },
  async dust(pose, size) {
    await show(pose, size);
    const { width, height, data } = await engine.bench.readDustMap();
    await upload('dust', data);
    return { width, height };
  },
  async exportMap() {
    await settle();
    const { width, height, data } = await engine.bench.readIsmMap();
    await upload('map', data);
    return { width, height };
  },
  async perf(pose) {
    await resize(...PERF_SIZE);
    engine.setView(pose, true);
    await settle();
    const measure = (0, eval)(`(${FRAME_MS_PAGE_FUNCTION})`) as (args: object) => Promise<number[]>;
    const frameMs = await measure({ pose, render });
    await assertLit();
    return frameMs;
  },
  armPoint: (radius) => engine.bench.armPoint(radius),
  ismMapGrid: () => engine.bench.ismMapGrid(),
};

await apply({ tuning: {}, render: {}, galaxy: {}, map: null, preset: null });
Object.assign(window, { bench: api });
