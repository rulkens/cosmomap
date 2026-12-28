import type { GalaxyEngineHandle } from '../../@types/engine/GalaxyEngineHandle';
import { HIGHLIGHT_SHOULDER } from '../../../../src/data/toneMapCurve';
import type { GalaxyEngineOptions } from '../../@types/engine/GalaxyEngineOptions';
import type { InstanceDraw } from '../../@types/engine/InstanceDraw';
import type { MilkyWayFadeReadout } from '../../@types/engine/MilkyWayFadeReadout';
import type { PassTiming } from '../../@types/engine/PassTiming';
import type { RenderSettings } from '../../@types/engine/RenderSettings';
import type { LodSettings } from '../../@types/engine/LodSettings';
import type { Vec2 } from '../../../../packages/shared/src/@types/math/Vec2';

import { createGpuTimingService } from '../../../../src/services/gpu/timing/gpuTimingService';
import { hasUrlGate } from '../../../../packages/shared/src/utils/url/hasUrlGate';

import { createFrameTimer } from './timing/createFrameTimer';
import { createReportThrottle } from './timing/createReportThrottle';
import { TIMING_SLOTS } from './timing/timingSlots';
import { createRafLoop } from './createRafLoop';
import type { GalaxyReadout } from '../../@types/engine/GalaxyReadout';
import { createGalaxyFieldHost } from '../../../../src/layers/milkyWay/field/host/utils/createGalaxyFieldHost';
import { createMapPart } from '../../../../src/layers/milkyWay/field/mapModel/createMapPart';
import { releaseMap } from '../../../../src/layers/milkyWay/field/mapModel/utils/releaseMap';
import { releaseGalaxyFieldHost } from '../../../../src/layers/milkyWay/field/host/utils/releaseGalaxyFieldHost';
import { fieldModelRowOf } from '../../../../src/layers/milkyWay/field/host/utils/fieldModelRowOf';
import type { FieldModelSync } from '../../../../src/layers/milkyWay/field/host/@types/FieldModelSync';
import { destroyField } from '../../../../src/layers/milkyWay/field/stages/utils/destroyField';
import { sameRequest } from '../../../../src/utils/loading/sameRequest';
import { encodeMapPreview } from '../../../../src/layers/milkyWay/field/overlay/render/encode/encodeMapPreview';
import type { MapPreviewSource } from '../../../../src/layers/milkyWay/field/overlay/@types/MapPreviewSource';
import { mapDustLayerFor } from '../../../../src/layers/milkyWay/field/mapModel/utils/mapDustLayerFor';
import type { IsmMapDef } from '../../../../src/layers/milkyWay/field/ismMap/@types/IsmMapDef';
import type { Ready } from '../../../../src/@types/rendering/Ready';
import type { StructureUnder } from '../../@types/structure/StructureUnder';
import { createFieldOverlayRenderer } from '../../../../src/layers/milkyWay/field/overlay/render/fieldOverlayRenderer';
import { drawFieldOverlay } from '../../../../src/layers/milkyWay/field/overlay/render/draw/drawFieldOverlay';
import { readbackOrientation } from '../../../../src/layers/milkyWay/field/ismMap/render/jobs/readbackOrientation';
import type { FieldHostTuning } from '../../../../src/layers/milkyWay/field/host/@types/FieldHostTuning';
import type { GalaxyHostTuning } from '../../../../src/layers/milkyWay/field/host/@types/GalaxyHostTuning';
import type { MapHostTuning } from '../../../../src/layers/milkyWay/field/host/@types/MapHostTuning';
import { createGalaxyRenderTargets } from './gpu/createGalaxyRenderTargets';
import type { TargetDivisors } from '../../@types/engine/TargetDivisors';
import { createOrbitCameraInput } from './camera/createOrbitCameraInput';
import { createPassTimingWindows } from './timing/createPassTimingWindows';
import { beginClearPass } from '../../../../src/services/gpu/lib/beginClearPass';
import { encodeBloom } from '../../../../src/services/gpu/renderers/bloom/render/encode/encodeBloom';
import { toBloomPassInputs } from './post/toBloomPassInputs';
import { createGradePipeline, GRADE_LAYOUT } from './post/createGradePipeline';
import { bindGroup } from '../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { createCloudPipelines } from './sprites/createCloudPipelines';
import { encodeStarPass } from './sprites/encodeStarPass';
import { encodeTransmittanceDust } from './sprites/encodeTransmittanceDust';
import { createGalaxyModel } from './model/createGalaxyModel';
import { createDerived } from '../../../../src/utils/cache/createDerived';
import { mapHostTuningOfDocument } from '../../../../src/layers/milkyWay/document/utils/mapHostTuningOfDocument';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { DEFAULT_GALAXY_LOOK } from '../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import { gradeIsActive } from './post/gradeIsActive';
import { linearGradeIsActive } from './post/linearGradeIsActive';
import { packLinearGradeUniforms } from './post/packLinearGradeUniforms';
import { toMilkyWayCloudTuning } from './sprites/toMilkyWayCloudTuning';
import { deriveFrameView } from './frame/deriveFrameView';
import { fieldHostRender } from './frame/fieldHostRender';
import { createOffscreenProbe } from './probe/createOffscreenProbe';
import { createBenchHooks } from './bench/createBenchHooks';
import type { GalaxyBenchHooks } from '../../@types/engine/GalaxyBenchHooks';
import { CLOUD_UNIFORM_FLOATS, packCloudUniforms } from './sprites/packCloudUniforms';
import {
  GRADE_UNIFORM_BUFFER_SIZE,
  GRADE_UNIFORM_FLOATS,
  packGradeUniforms,
} from './post/packGradeUniforms';
import { createBloomRenderer } from '../../../../src/services/gpu/renderers/bloom/render/bloomRenderer';
import { ready } from '../../../../src/services/gpu/ready';
import { destroyRenderer } from '../../../../src/services/gpu/destroyRenderer';
import { compileAllSpecs } from '../../../../src/services/gpu/compileAllSpecs';
import { createCompositorRenderer } from '../../../../src/services/gpu/renderers/compositor/render/compositorRenderer';
import { drawComposite } from '../../../../src/services/gpu/renderers/compositor/render/draw/drawComposite';
import { createAdditiveUpsampleRenderer } from '../../../../src/services/gpu/renderers/upsample/render/additiveUpsampleRenderer';
import { drawUpsample } from '../../../../src/services/gpu/renderers/upsample/render/draw/drawUpsample';
import type { ToolFrameView } from './frame/deriveFrameView';
import { DEFAULT_RENDER_SETTINGS } from '../data/defaultRenderSettings';
import { DEFAULT_LOD_SETTINGS } from '../data/defaultLodSettings';
import { DUST_MAP_FORMAT } from '../../../../src/layers/milkyWay/field/host/data/dustMapFormat';
import { FIELD_TARGET_IDS } from '../../../../src/layers/milkyWay/field/data/fieldTargetIds';

/** HDR working format for the scene + bloom pyramid — the runtime's `hdr` row. */
const HDR: GPUTextureFormat = 'rgba16float';

/** rAF deltas kept for the median — one second at 60 Hz. */
const FRAME_WINDOW = 60;

/** Timestamp spans kept per slot for its rolling mean — same window. */
const PASS_WINDOW = 60;

/**
 * Frames a slot may go unreported before its row is dropped. The query set
 * retains a gated-off pass's last tick values, so a row that stops running has
 * to disappear rather than freeze at a stale-but-plausible number.
 */
const PASS_STALE_FRAMES = 30;

/** How often the engine hands a `PerfReport` to the UI. */
const PERF_REPORT_INTERVAL_MS = 500;

/**
 * How often the engine hands a `MilkyWayFadeReadout` to the UI. Five times the
 * perf cadence: the fade tracks the camera, so at the perf interval a wheel
 * zoom would land a half-second before the numbers explaining it did.
 */
const FADE_REPORT_INTERVAL_MS = 100;

/** One array for every frame: the model is rebuilt whenever its input's identity moves. */
const NO_EXTRAS: FieldHostTuning['extras'] = [];

/**
 * GPU orchestration for the v1 sprite tier and the post
 * chain: device, targets, per-frame encode. The whole analytic field belongs
 * to the field host (`createGalaxyFieldHost` and the model rows, shared with the app); galaxy state to
 * `model/createGalaxyModel.ts`; camera to `createOrbitCameraInput`;
 * `timing/timingSlots.ts` is the one account of the pass chain. What is still
 * DUPLICATED here rather than shared is `runBloom`'s pass order and the cloud
 * pipelines, so a runtime sequence change must be mirrored by hand.
 */
export async function createGalaxyEngine(
  canvas: HTMLCanvasElement,
  opts: GalaxyEngineOptions = {},
): Promise<GalaxyEngineHandle & { readonly bench: GalaxyBenchHooks }> {
  // ---- device + canvas ----
  if (!navigator.gpu) throw new Error('no-webgpu');
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('no-adapter');
  // WebGPU features are opt-in both ways: requesting one the adapter lacks
  // throws, not requesting one it has leaves it off the device. Mirror the
  // adapter's advertised set, matching `services/gpu/device.ts`; on an
  // adapter without it, `createGpuTimingService` takes its no-op branch.
  const requiredFeatures: GPUFeatureName[] = [];
  if (adapter.features.has('timestamp-query')) requiredFeatures.push('timestamp-query');
  const device = await adapter.requestDevice({ requiredFeatures });
  const ctx = canvas.getContext('webgpu') as GPUCanvasContext;
  // Swap-chain config copied from `services/gpu/device.ts`:
  // `getPreferredCanvasFormat()` is NON-sRGB (`bgra8unorm` on macOS), so no
  // transfer function applies between the compositor's tone-mapped output and
  // the display. `alphaMode: 'premultiplied'` matches too, so the two chains
  // cannot quietly diverge there.
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'premultiplied' });

  // ---- ownership ledger ----
  // Every engine-scope GPU allocation registers at its own allocation site;
  // `dispose` walks this in reverse. An HMR remount hands the next engine the
  // same canvas, so a missed registration leaks a full set per remount.
  // Resources that own their own teardown (`targets`, `model`, `host`,
  // `bloomPyramid`, `compositor`, `aggregateUpsample`) keep delegating and are
  // deliberately absent here — which is also why nothing registered here is
  // ever reassigned.
  const owned: { destroy(): void }[] = [];
  const own = <T extends { destroy(): void }>(resource: T): T => {
    owned.push(resource);
    return resource;
  };

  // ---- static fullscreen-billboard quad ----
  const quad = own(
    device.createBuffer({
      label: 'galaxy:quad',
      size: 6 * 2 * 4,
      usage: GPUBufferUsage.VERTEX,
      mappedAtCreation: true,
    }),
  );
  new Float32Array(quad.getMappedRange()).set([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
  quad.unmap();

  // One internal render bag, merged by `setRender`. Seeded from the same two
  // constants the UI pushes on its first sync, so it can't drift from the
  // store slice + preset envelope — and, through them, the app's own
  // defaults. Declared before the model: its rebuild gates read it.
  const render = { ...DEFAULT_RENDER_SETTINGS, ...DEFAULT_LOD_SETTINGS };

  // ---- the analytic field: the host the app shares ----
  // Both hooks feed `model`, which is in scope by the time either fires (nothing rebuilds at
  // construction).
  const fieldHost = createGalaxyFieldHost(
    device,
    { hdrFormat: HDR, dustMapFormat: DUST_MAP_FORMAT },
    // The ISM copy's landing is the seeding view's cue; `model` is in scope by the time it fires.
    () => model.noteIsmMapLanded(),
    // The tool draws every frame, so a model's landing needs no render request.
    () => {},
    createMapPart,
  );
  const { rig, field: fieldState, modelSlot: fieldModelSlot } = fieldHost;
  const { state: mapState, patches } = fieldHost.map!;
  // The diagnostics and map previews are the tool's alone, so the app's bundle holds none.
  const overlayRenderer = createFieldOverlayRenderer(device, HDR, format);
  // The tool has no frame executor to gate on declarations: land every field pipeline at setup.
  await Promise.all([rig.field, rig.ism, rig.placement, overlayRenderer].map(compileAllSpecs));

  // Tool-only grade, one buffer a pass — see `packGradeUniforms` and `packLinearGradeUniforms`.
  // The bloom and compositor uniforms are owned by their shared factories below.
  const gradeUniform = (label: string): GPUBuffer =>
    own(
      device.createBuffer({
        label,
        size: GRADE_UNIFORM_BUFFER_SIZE,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      }),
    );
  const gradeBuf = gradeUniform('galaxy:grade');
  const linearGradeBuf = gradeUniform('galaxy:linearGrade');

  // ---- sprite-billboard pipelines: `createCloudPipelines.ts` ----
  // See that module's header for the "ONE uniform buffer per pass" and
  // "SEPARATE shader module per pass" landmines. `starUbo`/`dustUbo` are its
  // allocations, registered in this file's ownership ledger here.
  const cloudPipelines = await createCloudPipelines({ device, hdrFormat: HDR });
  const starUbo = own(cloudPipelines.starUbo);
  const dustUbo = own(cloudPipelines.dustUbo);
  const { starPipe, dustPipe, starBG, dustBG } = cloudPipelines;

  // ---- the aggregate composite: the RUNTIME's additive upsample ----
  // Fully generic — a covering-triangle 4-tap low-pass of whatever view it is
  // handed, additively blended into an `rgba16float` target. Its `draw`
  // rebuilds its bind group per call, so a reallocated aggregate view needs no
  // invalidation here.
  const aggregateUpsampleRenderer = createAdditiveUpsampleRenderer(device, { targetFormat: HDR });

  // ---- post chain: the RUNTIME's bloom pyramid + compositor ----
  // Both factories own their pipelines, samplers, and uniform buffers, and
  // both link the runtime's shaders (this tool's `wesl.toml` root is the runtime's).
  // Nothing about the glow or the tone curve is re-implemented here.
  const bloomRenderer = createBloomRenderer(device, { targetFormat: HDR });
  const compositorRenderer = createCompositorRenderer(device, {
    blend: 'replace',
    dstFormat: format,
    film: false,
  });
  // No frame executor here: compile what the bench draws before its first frame, so `ready`
  // hands each renderer back at once. The tool hosts no film look, so no film bloom renderer.
  await Promise.all(
    [aggregateUpsampleRenderer, bloomRenderer, compositorRenderer].map(compileAllSpecs),
  );
  const aggregateUpsample = ready(device, aggregateUpsampleRenderer)!;
  const bloom = ready(device, bloomRenderer)!;
  const compositor = ready(device, compositorRenderer)!;

  // ---- the tool-only post pipelines: `createGradePipeline.ts` ----
  const { linearGradePipe, gradePipe, gradeSampler } = await createGradePipeline({
    device,
    swapFormat: format,
    hdrFormat: HDR,
  });

  // ---- the galaxy itself: sprite buffers, extras ----
  // The model holds what the field host is tuned from (geometry, tuning,
  // seed, extras); `drawFrame` hands it over once per frame.
  const model = await createGalaxyModel({
    device,
    ismMapData: () => fieldState.ismCopy.current(),
    readOrientation: (grid) => readbackOrientation(rig.ism, grid),
    writeRingMeans: (means) => device.queue.writeBuffer(rig.ism.resources.ringMeans, 0, means),
    render,
    onStats: opts.onStats,
    onOrientationDiagnostics: opts.onOrientationDiagnostics,
  });

  // ---- size-dependent targets: HDR scene + star aggregate + bloom mips + LDR ----
  // Allocates nothing yet — the first `rebuildAll` is the unconditional one
  // below the ResizeObserver, once the canvas has adopted its backing size.
  const targets = createGalaxyRenderTargets(device, canvas, {
    hdr: HDR,
    swap: format,
    dustMap: DUST_MAP_FORMAT,
  });

  // ---- camera state (orbit) ----
  const camera = createOrbitCameraInput(canvas, { autoRotate: opts.autoRotate !== false });

  // The targets module never reads the render bag, so every divisor is handed
  // at once.
  const allDivisors = (): TargetDivisors => ({
    aggregate: render.aggregateDivisor,
    field: render.fieldDivisor,
    dustMap: render.dustDivisor,
    extras: render.extrasDivisor,
    shells: render.shellsDivisor,
    young: render.youngDivisor,
    dig: render.digDivisor,
  });

  // Reused scratch for the per-frame uniform packs — no per-frame allocation.
  // One scratch serves both cloud passes: each pack writes every lane before
  // its `writeBuffer`, so nothing of the star pass's fill survives into the
  // dust pass's (the BUFFERS still have to be separate — see
  // `makeCloudUniformBuffer`).
  const cloudData = new Float32Array(CLOUD_UNIFORM_FLOATS);
  const gradeData = new Float32Array(GRADE_UNIFORM_FLOATS);

  // Every knob reaches the next frame through the uniform pack or the field
  // host's per-frame tuning, so a merge is all that's needed — except the
  // divisors, which size render targets and own their comparisons downstream.
  function setRender(patch: Partial<RenderSettings & LodSettings>): void {
    Object.assign(render, patch);
    targets.setDivisors(allDivisors());
  }

  let pending = false;
  let opened: Galaxy | null = null;
  let openedLook: GalaxyLook = DEFAULT_GALAXY_LOOK;
  const openedTuning = createDerived<MapHostTuning, Galaxy>({
    key: (galaxy) => [galaxy, openedLook],
    compute: (galaxy) => mapHostTuningOfDocument(galaxy, openedLook),
  });
  /** Map draws the open galaxy itself; the loose settings only when none is open. */
  const drawsDocument = (): boolean => opened !== null && render.model === 'map';
  /** The drawn model's last sync; it stands while sprites draw. */
  let synced: FieldModelSync | null = null;

  /** The host's whole tuning for this frame; null until there is a galaxy for the chosen model. */
  function hostTuningFor(views: ToolFrameView): GalaxyHostTuning | null {
    const lanes = () => fieldHostRender(render, views, model.ismMapSeedingView);
    // Map draws the open galaxy itself, or nothing.
    if (render.model === 'map') {
      if (!opened) return null;
      const { colourStrength, dustWindow, dustShapeSize, dustWindowSize } = render;
      return {
        ...openedTuning.get(opened),
        render: { ...lanes(), colourStrength, dustWindow, dustShapeSize, dustWindowSize },
      };
    }
    const geometry = model.geometry;
    if (!geometry) return null;
    return {
      model: 'field',
      geometry,
      seed: model.seed,
      // Background galaxies' HII is a field component: no model draws it with their sprites.
      extras: NO_EXTRAS,
      field: model.fieldTuning,
      render: lanes(),
    };
  }

  const bench = createBenchHooks({
    device,
    host: fieldHost,
    drawsMap: () => render.model === 'map',
    geometry: () => model.geometry,
    dustMapTex: () => targets.dustMapTex,
  });

  // ---- resize ----
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const backingSize = (): Vec2 => [
    Math.max(1, Math.floor(canvas.clientWidth * dpr)),
    Math.max(1, Math.floor(canvas.clientHeight * dpr)),
  ];
  function resize(): void {
    const [w, h] = backingSize();
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    targets.rebuildAll(allDivisors());
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  // Adopt the backing size and allocate UNCONDITIONALLY rather than leaning on
  // `resize`: an HMR remount hands the new engine the SAME canvas node,
  // already at the right size, so `resize`'s early return would leave this
  // engine with no targets at all and the first `drawFrame` would throw on
  // `aggregateTex`. Every input `rebuildAll` reads — the device, the backing
  // size, the four divisors — is live by here.
  const [initialW, initialH] = backingSize();
  canvas.width = initialW;
  canvas.height = initialH;
  targets.rebuildAll(allDivisors());

  // ---- perf instrumentation ----

  // The honest instrument: wall time between consecutive rAF callbacks. Marked
  // from `rafLoop` rather than `drawFrame`, so the matcher's offscreen frames
  // (`sample`, `grab`, `step`) never enter the window — those render off the
  // rAF cadence and would read as impossibly fast frames.
  const frameTimer = createFrameTimer(FRAME_WINDOW);

  // The ordinal instrument: the runtime's timing service, imported whole. It
  // allocates nothing when the gate is off or the adapter lacks the feature.
  const timing = createGpuTimingService(device, hasUrlGate('gpuTimings'), TIMING_SLOTS);

  // Per-slot rolling means, accumulated off the service's subscription. See
  // createPassTimingWindows for why rows keep TIMING_SLOTS order and why a
  // slot is dropped after PASS_STALE_FRAMES unreported frames.
  const passTimingWindows = createPassTimingWindows(TIMING_SLOTS, PASS_WINDOW, PASS_STALE_FRAMES);
  const unsubscribeTiming = timing.subscribe((frame) => passTimingWindows.record(frame));
  const passTimings = (): readonly PassTiming[] => passTimingWindows.timings();

  // ---- post chain encoding ----

  /** One grade pass: `source` through `pipe` into `target`. */
  function encodeGrade(
    enc: GPUCommandEncoder,
    pipe: GPURenderPipeline,
    uniform: GPUBuffer,
    source: GPUTextureView,
    target: GPUTextureView,
    timestampWrites: GPURenderPassTimestampWrites | undefined,
  ): void {
    device.queue.writeBuffer(uniform, 0, gradeData);
    const pass = beginClearPass(enc, pipe.label, target, timestampWrites, 1);
    pass.setPipeline(pipe);
    pass.setBindGroup(
      0,
      bindGroup(device, GRADE_LAYOUT, {
        gradeSampler,
        gradeSource: source,
        gradeParams: uniform,
      }),
    );
    pass.draw(3);
    pass.end();
  }

  /**
   * encodePost — sceneTex through the shared compositor (exposure + one tone
   * curve) into `dstView`, with the tool-only grade on either side of it: on
   * linear light into `balancedTex` before, and on the composited picture
   * after. Each runs only while a knob of its is off identity. `scratchView`
   * is the LDR intermediate the second reads; it must match `dstView`'s size
   * and format, and is untouched when that pass is skipped.
   * `timed` is false for the offscreen readback paths (`sample`, `grab`):
   * letting them attach `timestampWrites` would overwrite the on-screen
   * composite's ticks with an offscreen pass's, marking slots consumed on a
   * frame they didn't belong to. A skipped pass claims no slot, so its HUD row
   * goes to a dash rather than freezing.
   */
  function encodePost(
    enc: GPUCommandEncoder,
    dstView: GPUTextureView,
    scratchView: GPUTextureView,
    timed: boolean,
  ): void {
    const writes = (slot: string): GPURenderPassTimestampWrites | undefined =>
      timed ? timing.descriptorFor(slot) : undefined;
    let source = targets.sceneTex.createView();
    if (linearGradeIsActive(render)) {
      const balanced = targets.balancedTex.createView();
      packLinearGradeUniforms(render, gradeData);
      encodeGrade(enc, linearGradePipe, linearGradeBuf, source, balanced, writes('grade:linear'));
      source = balanced;
    }
    const graded = gradeIsActive(render);
    const tonePass = beginClearPass(
      enc,
      'galaxy:compositePass',
      graded ? scratchView : dstView,
      writes('composite'),
      1,
    );
    drawComposite(
      tonePass,
      compositor,
      source,
      'replace',
      // Both HDR fields zero: the tool configures an SDR swap chain, where
      // spilled over-white energy would just clamp back to 1.0. The app's own
      // SDR path passes the same zeros — see ToneMap's field docs.
      {
        exposure: render.exposure,
        curve: render.tonemap,
        hdrKnee: 0,
        hdrHeadroom: 0,
        shoulder: drawsDocument() ? HIGHLIGHT_SHOULDER : 0,
        film: null,
      },
    );
    tonePass.end();
    if (!graded) return;

    packGradeUniforms(render, gradeData);
    encodeGrade(enc, gradePipe, gradeBuf, scratchView, dstView, writes('grade'));
  }

  // ---- frame loop ----
  // `drawFrame`'s own clock, and NOT the perf median's. This one is clamped
  // and advances on the offscreen paths too (`step`, `sample`, `grab`);
  // `createFrameTimer`'s is unclamped and advances only on rAF callbacks.
  // Folding them would silently change animation timing under a frame hitch.
  let prev = performance.now();
  // Last frame's fade, published by `rafLoop` on its own cadence. Null until the
  // first `drawFrame`; the offscreen paths write it too, which is harmless —
  // they render the same camera the on-screen frame does.
  let lastFade: MilkyWayFadeReadout | null = null;
  let lastViewProj: Float32Array | null = null;

  let mapPreview: StructureUnder = 'galaxy';
  /** The preview and stage token last measured: light and young read one upload. */
  let measured: { under: StructureUnder; token: object } | undefined;

  /** The chosen map of the last complete model; nothing while it has none. */
  function encodePreview(
    enc: GPUCommandEncoder,
    ism: Ready<IsmMapDef>,
    canvasView: GPUTextureView,
  ): void {
    const { committed, ledger } = mapState;
    const maps = rig.map.current;
    // Only Map has maps to show.
    if (!maps || !committed) return;
    let source: MapPreviewSource | null = null;
    if (mapPreview === 'dust') {
      source = { kind: 'dust', column: mapDustLayerFor(committed.model, maps.column).column };
    } else if (committed.model.lightMap && mapPreview !== 'galaxy') source = { kind: mapPreview };
    const token = ledger.tokens.get(mapPreview === 'dust' ? 'bake:dustColumn' : 'upload:light');
    const overlay = ready(device, overlayRenderer);
    if (!source || !token || !overlay) return;
    const stale = measured?.under !== mapPreview || measured.token !== token;
    encodeMapPreview(enc, overlay, rig.field, maps.draw, source, canvasView, stale);
    measured = { under: mapPreview, token };
  }

  function drawFrame(now: number): void {
    // Clamped so a long stall (tab restore, shader recompile) can't teleport
    // the damped camera.
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    const { eye, target, fov, dist } = camera.update(dt, now);
    const shiftX = camera.shiftX(canvas.clientWidth);
    // Every camera-and-settings derivation for this frame, in one pure call —
    // the sprite passes and BOTH field headers below read the same objects out
    // of it, which is what keeps the two representations of the cloud summing
    // to the same image as they fade and dim.
    const frameView = deriveFrameView({
      eye,
      target,
      fov,
      dist,
      shiftX,
      viewportPx: [canvas.width, canvas.height],
      render,
    });
    const { viewProj: vp, fade, galaxyWeight, debugViews } = frameView;
    lastFade = fade;
    lastViewProj = vp;

    // Two packs of the same struct, differing only in `viewportPx`: star gets
    // the AGGREGATE's dimensions (`stars.wesl` clamps sprite half-extents
    // against it), dust gets the canvas's. `fadeAlpha` carries
    // `debugGalaxyWeight`, dimming the legacy sprites as the analytic field's
    // shaders do.
    const tuning = toMilkyWayCloudTuning(render, model.starCount);
    const aggregatePx = targets.reducedSize(render.aggregateDivisor);
    // Each pack's own target height gives its focal term (symmetric fovY).
    const pxPerRadOf = (heightPx: number): number => heightPx / (2 * Math.tan(fov / 2));
    // `model` is the identity here, so the world eye IS the model-space eye.
    packCloudUniforms(
      vp,
      eye,
      aggregatePx,
      pxPerRadOf(aggregatePx[1]),
      tuning,
      fade.alpha * galaxyWeight,
      cloudData,
    );
    device.queue.writeBuffer(starUbo, 0, cloudData);
    packCloudUniforms(
      vp,
      eye,
      [canvas.width, canvas.height],
      pxPerRadOf(canvas.height),
      tuning,
      fade.alpha * galaxyWeight,
      cloudData,
    );
    device.queue.writeBuffer(dustUbo, 0, cloudData);

    // The orientation chain submits an encoder of its own that must precede this
    // frame's. The host's order is the app planner's: tune, step, then one plan
    // the encode and the composites both read.
    // Sprites draws no field. No model request and no sync: a `null` tuning would free the
    // field's textures and make switching back slow.
    const sprites = render.model === 'sprites';
    const hostTuning = sprites ? null : hostTuningFor(frameView);
    const row = hostTuning && fieldModelRowOf(fieldHost, hostTuning);
    let modelBehind = false;
    if (hostTuning) {
      // Every knob edit reaches the worker as a new input; the slot keeps the old model drawing
      // until the new one lands.
      const slot = row!.slot(fieldHost);
      const input = row!.request(hostTuning);
      // One build in flight: a drag's newer inputs wait, and the latest goes out when it lands.
      const busy = ['loading', 'committing'].includes(slot.state().kind);
      if (!busy && !sameRequest(slot.lastRequest(), input)) void slot.load(input);
      modelBehind = !sameRequest(slot.lastRequest(), input);
    }
    const sync = row && row.sync(fieldHost, hostTuning!, () => model.noteIsmMapLanded());
    if (!sprites && !hostTuning) releaseGalaxyFieldHost(fieldHost);
    // Sprites keeps the field for a quick way back; Map's textures go with Map.
    if (sprites) releaseMap(fieldHost);
    synced = sync ?? synced;
    const rebuilt = sync?.rebuilt ?? {};
    const building = sync?.pending ?? false;
    // A draft on screen still owes its finished maps.
    pending = building || modelBehind || (hostTuning !== null && patches.finishing());
    bench.afterSync(rebuilt, pending);
    if (rebuilt.orientationGrid) model.noteOrientationRebuilt(rebuilt.orientationGrid);
    const fieldReady = ready(device, rig.field);
    const ismReady = ready(device, rig.ism);
    const overlayReady = ready(device, overlayRenderer);
    // Untuned or still compiling and baking, the field plans and encodes nothing; this gate is
    // for the tool's dust view and overlays below, which the plan does not cover.
    const fieldLive =
      hostTuning !== null &&
      fieldReady !== null &&
      ismReady !== null &&
      overlayReady !== null &&
      sync?.drawable === true;
    const plan =
      fieldLive && row
        ? row.plan(fieldHost, hostTuning, FIELD_TARGET_IDS, frameView.camera.eye)
        : null;

    const timingCtx = timing.beginFrame();
    const enc = device.createCommandEncoder({ label: 'galaxy:frame' });
    // Star pass: additive billboards into the reduced-resolution aggregate,
    // like the app's `mw-aggregate` row. Any other model empties this list:
    // sprites off means sprite COST off, `encodeStarPass` issuing only its
    // clear. The debug views never suppress a draw; they dim the galaxy
    // through fadeAlpha's debugGalaxyWeight factor. No `setViewport`: the
    // aggregate's default viewport is the size the uniform was packed with.
    const starInstances: InstanceDraw[] = render.model === 'sprites' ? model.starInstances() : [];
    encodeStarPass({
      enc,
      timestampWrites: timing.descriptorFor('stars'),
      targetView: targets.aggregateTex.createView(),
      pipeline: starPipe,
      bindGroup: starBG,
      quad,
      instances: starInstances,
    });
    // Read per frame, not captured: a resize or a divisor drag replaces rows.
    const fieldTargets = targets.fieldTargets;
    if (plan && hostTuning && row) {
      row.encode(enc, fieldHost, {
        tuning: hostTuning,
        plan,
        camera: frameView.camera,
        exposure: render.analyticExposure,
        fade: fade.alpha,
        targets: fieldTargets,
        timestampWrites: (id) =>
          timing.descriptorFor(id === 'field' || id === 'dustMap' ? id : `hii:${id}`),
      });
    }

    const sharpen = !drawsDocument() || render.dustSharpen;
    // Scene pass: the aggregate folded into HDR, then transmittance dust over
    // it. The order matches the app's HDR content order — dust multiplies the
    // upsampled starlight, silhouetting a lane against the glow it blocks.
    {
      // A timestamp pair brackets a whole pass, so what shares a pass shares a slot. See TIMING_SLOTS.
      const sceneView = targets.sceneTex.createView();
      let pass = beginClearPass(
        enc,
        'galaxy:scenePass',
        sceneView,
        timing.descriptorFor('scene'),
        1,
      );
      // Timing on only: an extra pass costs a tile store and load on this GPU.
      const split = (part: 'starPoints' | 'rest'): GPURenderPassEncoder => {
        pass.end();
        pass = enc.beginRenderPass({
          label: `galaxy:scenePass:${part}`,
          colorAttachments: [{ view: sceneView, loadOp: 'load', storeOp: 'store' }],
          timestampWrites: timing.descriptorFor(`scene:${part}`),
        });
        return pass;
      };
      // Every representation here is additive into the SAME attachment, so the
      // crossfade is just which of them ran this frame, each already carrying
      // its own weight — summation order carries no meaning. The tool-only
      // dust view shares the gate its pass ran under inside `encodeField`.
      drawUpsample(pass, aggregateUpsample, targets.aggregateTex.createView());
      if (fieldLive && plan && row) {
        // The tool has no dust map, so the field composites are the plain additive upsample.
        pass = row.composite(
          pass,
          (p, view) => drawUpsample(p, aggregateUpsample, view),
          fieldHost,
          plan,
          fieldTargets,
          sharpen,
          timing.enabled ? split : undefined,
        );
        if (debugViews.dust > 0) drawUpsample(pass, aggregateUpsample, fieldTargets.dustView.view);
        // The diagnostics present straight into `sceneTex` at full
        // canvas resolution — a divisor-matched offscreen and the upsample's
        // 4-tap reconstruction are both wrong for them; see the field pass.
        // Both blend additively into whatever the composites added.
        drawFieldOverlay(pass, overlayReady, rig.field, rig.ism, {
          ismMap: debugViews.ismMap > 0,
          orientation: debugViews.orientation > 0,
        });
      }
      // The legacy DUST pill gates UPSTREAM, at generation (`paramsForEngine`).
      const dustInstances = render.model === 'sprites' ? model.dustInstances() : [];
      encodeTransmittanceDust(pass, dustPipe, dustBG, quad, dustInstances);
      pass.end();
    }
    encodeBloom(
      enc,
      bloom,
      toBloomPassInputs(targets, {
        threshold: render.bloomThreshold,
        strength: render.bloom,
        timestamps: timing.descriptorFor('bloom'),
        drawGlow:
          fieldLive && plan && row && render.bloom > 0
            ? (pass) =>
                row.glow(pass, fieldHost, plan, fieldTargets, render.bloomThreshold, sharpen)
            : undefined,
      }),
    );
    const canvasView = ctx.getCurrentTexture().createView();
    encodePost(enc, canvasView, targets.ldrTex.createView(), true);
    // Over the finished picture, so the map is read at no exposure and no bloom.
    if (mapPreview !== 'galaxy' && fieldLive) encodePreview(enc, ismReady, canvasView);
    // Resolve + copy the query set into this frame's staging buffer. Must be
    // recorded into the encoder before it is finished, and the service's own
    // `mapAsync` is deferred to a microtask so it lands after this submit —
    // don't add synchronisation of any kind around it.
    timing.endFrame(timingCtx, enc);
    device.queue.submit([enc.finish()]);
  }

  // ---- headless readback paths ----
  // Owns its own allocations, so it is absent from the ownership ledger and
  // `dispose` calls its `destroy` alongside the other self-owning modules.
  const offscreenProbe = createOffscreenProbe({
    device,
    format,
    drawFrame,
    encodePost,
    starCount: () => model.starCount,
  });

  // Both readouts drive React state, so a per-frame dispatch would put the
  // readout's own re-render inside the frame it is describing.
  const perfReport = createReportThrottle(PERF_REPORT_INTERVAL_MS);
  const fadeReport = createReportThrottle(FADE_REPORT_INTERVAL_MS);

  function readout(): GalaxyReadout {
    return {
      light: synced?.lightCount ?? 0,
      dust: synced ? synced.dustCount : 0,
      pending,
    };
  }

  const rafLoop = createRafLoop((now) => {
    frameTimer.mark(now);
    drawFrame(now);
    // `lastFade` first: nothing to publish yet must not consume the interval.
    if (lastFade && fadeReport.due(now)) opts.onFade?.(lastFade);
    if (perfReport.due(now)) {
      const frameMs = frameTimer.medianMs();
      opts.onPerf?.({
        frameMs,
        fps: frameMs > 0 ? 1000 / frameMs : 0,
        passes: passTimings(),
        timingEnabled: timing.enabled,
        readout: readout(),
      });
    }
  });
  if (!opts.manualFrames) rafLoop.start();

  const handle = {
    setParams: model.setParams,
    setRender,
    setFieldTuning: model.setFieldTuning,
    setView: camera.setView,
    setAutoRotate: camera.setAutoRotate,
    setInsets: camera.setInsets,
    setExtras: model.setExtras,
    step: (now?: number): void => drawFrame(now ?? performance.now()),
    sample: offscreenProbe.sample,
    getCamera: camera.getCamera,
    getViewProj: () => lastViewProj,
    setDocument: (galaxy: Galaxy | null, look: GalaxyLook): void => {
      opened = galaxy;
      openedLook = look;
    },
    setMapPreview: (under: StructureUnder): void => {
      mapPreview = under;
    },
    grab: offscreenProbe.grab,
    bench: bench.hooks,
    dispose(): void {
      rafLoop.stop();
      unsubscribeTiming();
      timing.destroy();
      destroyRenderer(overlayRenderer);
      destroyRenderer(bloomRenderer);
      destroyRenderer(compositorRenderer);
      destroyRenderer(aggregateUpsampleRenderer);
      void patches.stop();
      fieldModelSlot.cancel();
      mapState.modelSlot.cancel();
      releaseGalaxyFieldHost(fieldHost);
      destroyField(rig, fieldState);
      // The size-dependent targets outlive every other resource here — the
      // only ones reallocated on resize, so an engine torn down and rebuilt
      // (an HMR remount hands the new engine the same canvas) must destroy
      // them explicitly rather than relying on the ownership ledger.
      targets.destroy();
      offscreenProbe.destroy();
      model.destroy();
      for (let i = owned.length - 1; i >= 0; i--) owned[i]!.destroy();
      ro.disconnect();
      camera.dispose();
    },
  };
  return handle;
}
