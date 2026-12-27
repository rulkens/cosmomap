import { initGpu } from '@cosmomap/shared/src/services/gpu/device';
import {
  DEFAULT_TONE_MAP_CURVE,
  DEFAULT_EXPOSURE,
  DEFAULT_BLOOM_STRENGTH,
} from '../../../../src/data/defaults';
import { createGpuTimingService } from '../../../../src/services/gpu/timing/gpuTimingService';
import { createJitterMaskSlot } from '../../../../src/services/loading/createJitterMaskSlot';
import { planVolumeAccumulation } from '../../../../src/utils/volume/planVolumeAccumulation';
import { NEBULA_MARCH_STEPS_BY_TIER } from '../../../../src/layers/nebulae/march/data/nebulaMarchStepsByTier.constants';
import { NEBULA_SAMPLE_CAP_BY_TIER } from '../../../../src/layers/nebulae/march/data/nebulaSampleCapByTier.constants';
import { hasUrlGate } from '@cosmomap/shared/src/utils/url/hasUrlGate';
import { createRafLoop } from '../../../../tools/utils/async/createRafLoop';
import { createOrbitCameraInput } from '../../../../tools/utils/camera/createOrbitCameraInput';
import { createFrameTimer } from '../../../../tools/utils/perf/createFrameTimer';
import { createPassTimingWindows } from '../../../../tools/utils/perf/createPassTimingWindows';
import { createReportThrottle } from '../../../../tools/utils/perf/createReportThrottle';
import type { NebulaRecipe } from '../../../../src/@types/data/nebula/NebulaRecipe';
import type { NebulaLook } from '../../../../src/@types/data/nebula/NebulaLook';
import type { VolumeAccumulationPlan } from '../../../../src/@types/rendering/VolumeAccumulationPlan';
import type { NebulaVolume } from '../../../../src/layers/nebulae/@types/NebulaVolume';
import type { NebulaBoxFrame } from '../../@types/engine/NebulaBoxFrame';
import type { NebulaEngineHandle } from '../../@types/engine/NebulaEngineHandle';
import type { NebulaEngineOptions } from '../../@types/engine/NebulaEngineOptions';
import type { NebulaPost } from '../../@types/engine/NebulaPost';
import type { NebulaTargets } from '../../@types/engine/NebulaTargets';
import type { NebulaView } from '../../@types/engine/NebulaView';
import type { NebulaViewCamera } from '../../@types/engine/NebulaViewCamera';
import { nebulaBoxFrame } from './camera/nebulaBoxFrame';
import { nebulaCameraMatrices } from './camera/nebulaCameraMatrices';
import { nebulaViewCamera } from './camera/nebulaViewCamera';
import { sunImageRect } from './camera/sunImageRect';
import { TIMING_SLOTS } from './data/timingSlots.constants';
import { createNebulaRenderers } from './frame/createNebulaRenderers';
import { createNebulaTargets } from './frame/createNebulaTargets';
import { encodeNebulaFrame } from './frame/encodeNebulaFrame';
import { loadDraftVolume } from './volume/loadDraftVolume';
import { loadShippedVolume } from './volume/loadShippedVolume';

const PERF_WINDOW = 60;
const PERF_STALE_FRAMES = 30;
const PERF_REPORT_INTERVAL_MS = 500;

/**
 * The bench's engine: it draws one nebula volume with the Layer's march and the app's post chain.
 * It draws every frame; the march alone rests once its running mean is full.
 */
export async function createNebulaEngine(
  canvas: HTMLCanvasElement,
  { onPerf, insetRightPx = 0 }: NebulaEngineOptions = {},
): Promise<NebulaEngineHandle> {
  const { device, context, format } = await initGpu(canvas, {
    requiredFeatures: ['texture-compression-astc', 'texture-compression-bc'],
  });
  device.addEventListener('uncapturederror', (event) =>
    console.error('WebGPU error', (event as GPUUncapturedErrorEvent).error.message),
  );
  const renderers = await createNebulaRenderers(device, format);
  const jitter = createJitterMaskSlot(
    device,
    renderers.nebula.resources.jitterMask,
    'nebula-workbench-jitter',
  );
  await jitter.load();
  if (jitter.current() === null) throw new Error('the jitter mask did not load');

  // Box coordinates, pc (`NebulaBoxFrame`); the view buttons place it.
  const camera = createOrbitCameraInput(canvas, {
    autoRotate: false,
    start: { az: 0, el: 0, dist: 10 },
    fovRad: 1,
    minDist: 0.05,
    maxDist: 5000,
    dragRate: 0.006,
    panRate: 0,
    zoomRate: 0.0012,
    spinRate: 0.12,
  });
  camera.setInsets(0, insetRightPx);
  // NDC x of the view's centre: the camera's shift is signed for a projection term, hence the minus.
  const shiftNdcX = (): number => -camera.shiftX(canvas.clientWidth);

  let volume: NebulaVolume | null = null;
  let frame: NebulaBoxFrame | null = null;
  let image: { sizePx: readonly [number, number]; tan: number } = { sizePx: [1, 1], tan: 0 };
  let look: NebulaLook | null = null;
  let post: NebulaPost = {
    exposure: DEFAULT_EXPOSURE,
    curve: DEFAULT_TONE_MAP_CURVE,
    bloom: DEFAULT_BLOOM_STRENGTH,
  };
  let view: NebulaView = 'sun';
  let placed: NebulaViewCamera | null = null;
  let targets: NebulaTargets | null = null;
  let plan: VolumeAccumulationPlan | undefined;
  let stillFrames = 0;
  let lastPose = '';
  let lastRect = '';
  let shownId: string | null = null;
  let volumeStamp = 0;
  let latest = 0;
  let frameIndex = 0;
  const rectListeners = new Set<(rect: DOMRectReadOnly | null) => void>();
  const abort = new AbortController();

  // Named views snap, so the image rectangle is right from the first frame.
  const place = (): void => {
    if (!frame) return;
    placed = nebulaViewCamera(view, frame.sunPc, image.tan);
    camera.setView(placed.pose, true);
  };

  const timing = createGpuTimingService(device, hasUrlGate('gpuTimings'), TIMING_SLOTS);
  const passWindows = createPassTimingWindows(TIMING_SLOTS, PERF_WINDOW, PERF_STALE_FRAMES);
  const unsubscribeTiming = timing.subscribe((timed) => passWindows.record(timed));
  const frameTimer = createFrameTimer(PERF_WINDOW);
  const report = createReportThrottle(PERF_REPORT_INTERVAL_MS);

  const resize = (): NebulaTargets => {
    const max = device.limits.maxTextureDimension2D;
    const side = (css: number) =>
      Math.max(1, Math.min(max, Math.round(css * window.devicePixelRatio)));
    const width = side(canvas.clientWidth);
    const height = side(canvas.clientHeight);
    if (!targets || targets.sizePx[0] !== width || targets.sizePx[1] !== height) {
      targets?.destroy();
      canvas.width = width;
      canvas.height = height;
      targets = createNebulaTargets(device, width, height);
    }
    return targets;
  };

  const reportImageRect = (): void => {
    if (rectListeners.size === 0) return;
    const unmoved =
      view === 'sun' &&
      placed !== null &&
      JSON.stringify(camera.getCamera()) === JSON.stringify(placed.pose);
    const rect = unmoved
      ? sunImageRect(
          { width: canvas.clientWidth, height: canvas.clientHeight },
          shiftNdcX(),
          image.sizePx,
          Math.tan(placed!.fovRad / 2),
          image.tan,
        )
      : null;
    const key = JSON.stringify(rect);
    if (key === lastRect) return;
    lastRect = key;
    rectListeners.forEach((listener) => listener(rect));
  };

  let last = performance.now();
  const loop = createRafLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frameTimer.mark(now);
    const at = resize();
    const fovRad = placed?.fovRad ?? 1;
    camera.setPanRate((2 * Math.tan(fovRad / 2)) / Math.max(1, canvas.clientHeight));
    const { eye, target } = camera.update(dt, now);
    const matrices =
      frame && nebulaCameraMatrices(frame, { eye, target, fovRad }, at.sizePx, shiftNdcX());
    // In f32, so a damped camera counts as still once the GPU can no longer see it move.
    const pose = matrices ? `${matrices.viewProj.join()};${at.sizePx.join()}` : '';
    stillFrames = pose === lastPose ? stillFrames + 1 : 0;
    lastPose = pose;
    const planned = planVolumeAccumulation(
      plan,
      { stillFrames },
      { tier: 'large', frameIndex: frameIndex++ },
      volume && look ? JSON.stringify([volumeStamp, look]) : null,
      NEBULA_SAMPLE_CAP_BY_TIER,
      NEBULA_MARCH_STEPS_BY_TIER,
    );
    plan = planned.value;

    const timed = timing.beginFrame();
    const encoder = device.createCommandEncoder({ label: 'nebula-workbench:frame' });
    encodeNebulaFrame(encoder, {
      renderers,
      targets: at,
      timing,
      output: context.getCurrentTexture().createView(),
      post,
      march: volume && look && matrices ? { volume, look, camera: matrices, plan } : null,
    });
    timing.endFrame(timed, encoder);
    device.queue.submit([encoder.finish()]);
    reportImageRect();

    if (report.due(now)) {
      const frameMs = frameTimer.medianMs();
      onPerf?.({
        frameMs,
        fps: frameMs > 0 ? 1000 / frameMs : 0,
        passes: passWindows.timings(),
        timingEnabled: timing.enabled,
      });
    }
  });
  loop.start();

  return {
    async setVolume(id, choice) {
      const request = ++latest;
      const load = choice === 'shipped' ? loadShippedVolume : loadDraftVolume;
      // Both settle before either throws, so a failed recipe cannot strand the loaded texture.
      const [fetched, loaded] = await Promise.allSettled([
        fetch(`/api/nebula/${id}/recipe`, { signal: abort.signal }),
        load(device, id, abort.signal),
      ]);
      if (loaded.status === 'rejected') throw loaded.reason;
      const next = loaded.value;
      try {
        if (fetched.status === 'rejected') throw fetched.reason;
        if (!fetched.value.ok) throw new Error(`recipe: ${fetched.value.status}`);
        const recipe = (await fetched.value.json()) as NebulaRecipe;
        if (request !== latest || abort.signal.aborted) {
          next.texture.destroy();
          return;
        }
        const [width, height] = recipe.image.sizePx;
        const halfRad = ((recipe.image.widthArcmin / 60) * (Math.PI / 180) * (height / width)) / 2;
        const nextImage = { sizePx: [width, height] as const, tan: Math.tan(halfRad) };
        const nextFrame = nebulaBoxFrame(next.modelMatrix);
        volume?.texture.destroy();
        volume = next;
        volumeStamp++;
        image = nextImage;
        frame = nextFrame;
      } catch (error) {
        next.texture.destroy();
        throw error;
      }
      // A shipped/draft swap keeps the camera; only another nebula moves it.
      if (shownId !== id) place();
      shownId = id;
    },
    setLook(next) {
      look = next;
    },
    setPost(next) {
      post = next;
    },
    setView(next) {
      view = next;
      place();
    },
    setAutoRotate: camera.setAutoRotate,
    setInsetLeft: (px) => camera.setInsets(px, insetRightPx),
    onImageRect(listener) {
      rectListeners.add(listener);
      lastRect = '';
      return () => void rectListeners.delete(listener);
    },
    dispose() {
      abort.abort();
      loop.stop();
      camera.dispose();
      unsubscribeTiming();
      timing.destroy();
      volume?.texture.destroy();
      targets?.destroy();
      device.destroy();
    },
  };
}
