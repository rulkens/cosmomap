/**
 * The bench's long-lived process: one Vite server, one headless Chromium page with the engine
 * warm, and a command endpoint on the same port. Started by `bench.ts start`; exits on `stop`
 * or after 30 idle minutes. A saved source file reloads the page before the next command.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Page } from '@playwright/test';
import { createLogger, createServer } from 'vite';
import sharp from 'sharp';
import { launchChromium } from '../../utils/browser/launchChromium';
import { argValue } from '../../utils/cli/argValue';
import { PROJECT_ROOT } from '../../utils/io/projectRoot';
import { median } from '../../utils/perf/median';
import { withTimeout } from '../../utils/async/withTimeout';
import type { BenchArgs } from '../@types/bench/BenchArgs';
import type { BenchPageApi } from '../@types/bench/BenchPageApi';
import type { BenchState } from '../@types/bench/BenchState';
import type { BenchPose } from '../@types/bench/BenchPose';
import type { ViewPose } from '../@types/engine/ViewPose';
import { parseViewScreen } from '../src/link/parseViewScreen';
import type { DustScoreImage } from '../@types/matcher/DustScoreImage';
import type { DustScoreMode } from '../@types/matcher/DustScoreMode';
import type { GalaxyDustColumnMap } from '../../@types/galaxyStructure/GalaxyDustColumnMap';
import { BENCH_POSE_GROUPS } from './benchPoses';
import { SAME_POSES, SAME_PRESETS } from './samePresets.constants';
import { discTransmission, TAN_HALF_FOV } from './utils/discTransmission';
import type { ExposureStack } from '../@types/bench/ExposureStack';
import { ToneMapCurve } from '../../../src/data/toneMapCurve';
import { scoreBench } from './scoreBench';
import { benchDir } from './utils/benchDir';
import { faceOnScoreImage } from './utils/faceOnScoreImage';
import { changeStats } from './utils/changeStats';
import { flickerScore } from './utils/flickerScore';
import { meanAbsDiff } from './utils/meanAbsDiff';
import { mergeTuning } from './utils/mergeTuning';
import { octaveContrast } from './utils/octaveContrast';
import { strafePoses } from './utils/strafePoses';
import { turnPoses } from './utils/turnPoses';
import { turnResiduals } from './utils/turnResiduals';
import { waitForGpuLock } from './utils/waitForGpuLock';
import { withGpuLock } from './utils/withGpuLock';
import { clampExposure } from '../../../src/utils/tonemap/clampExposure';
import { captureExposureStack } from './utils/captureExposureStack';
import { writeContactSheet } from './utils/writeContactSheet';
import { zoomPoses } from './utils/zoomPoses';

const IDLE_MS = 30 * 60_000;
const BOOT_TIMEOUT_MS = 200_000;
/** A preset's maps and field model can take most of a minute on a loaded machine. */
const LINK_TIMEOUT_MS = 180_000;
/** After the first error during boot, how long to wait for it to come up anyway. */
const BOOT_ERROR_GRACE_MS = 1000;
const SHOT_SIZE = 900;
const SWEEP_SIZE = 600;
/** About the Sun's galactocentric radius in model units, where the zoom picks its arm point. */
const ZOOM_RADIUS = 5;
/** Commands that take the GPU lock themselves; the others only wait for it. */
const TIMED_COMMANDS = ['perf', 'sweep-zoom'];
const LOCK_GRACE_MS = 5000;
/** First and last run of a timing further apart than this: the machine moved under it. */
const DRIFT_MS = 0.3;
/** Runs of each side of a perf measurement, interleaved. */
const PERF_ROUNDS = 3;
const EMPTY_STATE: BenchState = {
  tuning: {},
  render: {},
  galaxy: {},
  map: null,
  preset: null,
};

const port = Number(argValue(process.argv, '--port'));
const outRoot = resolve(benchDir(), String(port));
const url = `http://localhost:${port}`;

const blobs = new Map<string, Buffer>();
let errors: string[] = [];
let revision = 0;
let stale = true;
let state = EMPTY_STATE;
let ready = false;
let lastActivity = Date.now();
let page: Page;

function noteError(message: string): void {
  // Drop stack frames, and Vite's two names for one transform failure.
  const short = message
    .split('\n      at ')[0]!
    .replace(/^(Pre-transform|Internal server) error: /, '')
    .slice(0, 600);
  if (!errors.includes(short) && errors.length < 8) errors.push(short);
}

const logger = createLogger('error');
logger.error = (message): void => noteError(message);

async function body(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const { pathname, searchParams } = new URL(request.url ?? '/', url);
  if (pathname.startsWith('/blob/')) {
    blobs.set(decodeURIComponent(pathname.slice('/blob/'.length)), await body(request));
    response.end();
  } else if (pathname === '/map') {
    response.end(readFileSync(searchParams.get('path')!));
  } else if (pathname === '/cmd' && request.headers['x-bench'] === '1') {
    const { cmd, args } = JSON.parse((await body(request)).toString()) as {
      cmd: string;
      args: BenchArgs;
    };
    // `status` and `wait` answer at once: probes must not sit behind a running command.
    const result =
      cmd === 'status' ? status() : await (cmd === 'wait' ? waitForSave(args) : enqueue(cmd, args));
    const reply = { port, worktree: PROJECT_ROOT, ...result };
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify(reply));
    if (cmd === 'stop') void shutdown();
  } else {
    response.statusCode = 404;
    response.end();
  }
}

const server = await createServer({
  configFile: resolve(PROJECT_ROOT, 'tools/galaxy-renderer/vite.config.ts'),
  // Per port: instances side by side must not rewrite each other's optimised deps.
  cacheDir: resolve(PROJECT_ROOT, `node_modules/.vite-galaxy-bench/${port}`),
  customLogger: logger,
  server: { port, strictPort: true },
  plugins: [
    {
      name: 'galaxy-bench-api',
      configureServer(vite) {
        vite.middlewares.use('/__bench', (request, response) => {
          handle(request, response).catch((error: unknown) => {
            response.statusCode = 500;
            response.end(String(error));
          });
        });
      },
    },
  ],
});
await server.listen();
const browser = await launchChromium();

server.watcher.on('all', (_event, file) => {
  const loaded = (server.moduleGraph.getModulesByFile(file)?.size ?? 0) > 0;
  // A lib .wesl is a watch dependency of the linked module, not a module of its own.
  if (!loaded && !file.endsWith('.wesl')) return;
  stale = true;
  revision++;
});

/** A page in its own context that reports its errors and never hot-swaps. */
async function newPage(width: number, height: number, dpr: number): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => noteError(error.message));
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' || /invalid|wgsl|validation/i.test(text)) noteError(text);
  });
  // Vite still updates its module graph; the page just never hot-swaps. Reloads are ours.
  await page.routeWebSocket(
    (socketUrl) => socketUrl.searchParams.has('token'),
    (socket) => void socket.connectToServer().onMessage(() => {}),
  );
  return page;
}

/** A fresh page when anything it loaded has changed; true when it booted one. */
async function ensurePage(): Promise<boolean> {
  if (!stale) return false;
  stale = false;
  await page?.context().close();
  page = await newPage(1400, 900, 2);
  const start = Date.now();
  let firstError = 0;
  try {
    await page.goto(`${url}/bench/index.html`);
    for (;;) {
      if (await page.evaluate('window.bench !== undefined')) return true;
      if (errors.length > 0) firstError ||= Date.now();
      if (firstError && Date.now() - firstError > BOOT_ERROR_GRACE_MS) break;
      if (Date.now() - start > BOOT_TIMEOUT_MS) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error('the page did not boot');
  } catch (error) {
    stale = true;
    throw error;
  }
}

/** Calls a `window.bench` method: source text, because tsx injects `__name` into functions. */
function call<K extends keyof BenchPageApi>(
  method: K,
  ...args: Parameters<BenchPageApi[K]>
): Promise<Awaited<ReturnType<BenchPageApi[K]>>> {
  return page.evaluate(`window.bench.${method}(...${JSON.stringify(args)})`);
}

const floats = (key: string): Float32Array => {
  const bytes = blobs.get(key)!;
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
};

async function writePng(key: string, size: number, path: string): Promise<void> {
  await sharp(blobs.get(key)!, { raw: { width: size, height: size, channels: 4 } })
    .removeAlpha()
    .png({ compressionLevel: 1 })
    .toFile(path);
}

function outDir(args: BenchArgs, name: string): string {
  const dir = args.out ? resolve(String(args.out)) : resolve(outRoot, name);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** A free pose as the workbench's link spells it, `view=az:el:dist[:tx:ty:tz]`. */
function freePose(word: string): BenchPose[] {
  if (!word.startsWith('view=')) return [];
  const [az, el, dist, x = 0, y = 0, z = 0] = word.slice(5).split(':').map(Number);
  return [{ name: 'view', pose: { az: az!, el: el!, dist: dist!, target: [x, y, z] } }];
}

/** Group or pose names or `view=` poses, comma-separated. */
function poses(spec: unknown, fallback: string): BenchPose[] {
  const { core = [], ...rest } = BENCH_POSE_GROUPS;
  const all = Object.values(rest).flat();
  return String(spec ?? fallback)
    .split(',')
    .flatMap((name) => {
      const group = name === 'all' ? all : BENCH_POSE_GROUPS[name];
      const named = all.filter((p) => p.name === name).slice(0, 1);
      const found = group ?? (named.length > 0 ? named : freePose(name));
      if (found.length === 0) {
        const known = [...Object.keys(BENCH_POSE_GROUPS), 'all', ...all.map((p) => p.name)];
        throw new Error(`unknown pose ${name}; known: ${known.join(', ')}`);
      }
      return found;
    });
}

async function shot(args: BenchArgs): Promise<object> {
  const list = poses(args.poses, 'outside,inside,core');
  const size = Number(args.size ?? SHOT_SIZE);
  const dir = outDir(args, 'shot');
  await call('shots', list, size);
  const refPath = args.ref ? String(args.ref) : null;
  const shots = await Promise.all(
    list.map(async ({ name }) => {
      const path = resolve(dir, `${name}.png`);
      await writePng(name, size, path);
      return { label: name, path };
    }),
  );
  const sheet = resolve(dir, 'sheet.png');
  const reference = refPath ? [{ label: 'reference', path: refPath }] : [];
  await writeContactSheet([...reference, ...shots], sheet);
  return { sheet, dir, poses: list.map((p) => p.name) };
}

/** Every `SAME_PRESETS` file of `--presets`, loaded as the workbench loads it, at `SAME_POSES`. */
async function same(args: BenchArgs): Promise<object> {
  const list = poses(SAME_POSES.join(','), '');
  const dir = outDir(args, 'same');
  for (const preset of SAME_PRESETS) {
    // A page per preset, so nothing one leaves behind reaches the next.
    stale = true;
    await ensurePage();
    const path = resolve(String(args.presets), `${preset}.json`);
    await call('preset', readFileSync(path, 'utf8'), path);
    await call('shots', list, SHOT_SIZE);
    for (const { name } of list) {
      await writePng(name, SHOT_SIZE, resolve(dir, `${preset}-${name}.png`));
    }
  }
  // The preset bypassed `state`; the next command boots clean.
  stale = true;
  return { dir, shots: SAME_PRESETS.length * list.length };
}

const TRANSMIT_SIZE = 1536;

/** `--doc`'s transmission at each of `--av`, as `<out>/T-<av>.f32` (`discTransmission`). */
async function transmit(args: BenchArgs): Promise<object> {
  const dir = outDir(args, 'transmit');
  const doc = JSON.parse(readFileSync(resolve(String(args.doc)), 'utf8')) as {
    galaxy: { dust: { meanAv: number } };
  };
  const wanted = String(args.av ?? doc.galaxy.dust.meanAv)
    .split(',')
    .map(Number);
  let pose: ViewPose = { az: 0.5, el: 1.5603, dist: 1, target: [0, 0, 0] };
  let outerRadius = 0;
  const views = async (av: number): Promise<ExposureStack> => {
    stale = true;
    await ensurePage();
    doc.galaxy.dust.meanAv = av;
    await call('preset', JSON.stringify(doc), resolve(String(args.doc)));
    outerRadius ||= (await call('ismMapGrid')).outerRadius;
    // The disc fills the frame.
    pose = { ...pose, dist: (outerRadius / TAN_HALF_FOV) * 1.04 };
    return captureExposureStack(async (exposure) => {
      // Under the compositor's lowest exposure, the field itself is dimmed by the rest.
      const post = clampExposure(exposure);
      await call('patchRender', {
        tonemap: ToneMapCurve.Linear,
        exposure: post,
        analyticExposure: exposure / post,
        bloom: 0,
      });
      await call('shots', [{ name: 'view', pose }], TRANSMIT_SIZE);
      return Uint8Array.from(blobs.get('view')!);
    });
  };
  const clear = await views(0);
  for (const av of wanted) {
    const t = discTransmission(await views(av), clear, TRANSMIT_SIZE, pose, outerRadius);
    writeFileSync(resolve(dir, `T-${av}.f32`), t);
  }
  stale = true;
  return { dir, av: wanted };
}

/** `--ref <column map>` scored against a linear candidate; the parts and bands, rounded. */
async function scored(
  args: BenchArgs,
  candidate: () => DustScoreImage | GalaxyDustColumnMap,
): Promise<object> {
  if (!args.ref) return {};
  const mode: DustScoreMode = args.mode === 'aligned' ? 'aligned' : 'character';
  const score = await scoreBench(candidate(), String(args.ref), mode);
  const round = (_key: string, v: unknown): unknown =>
    typeof v === 'number' ? Number(v.toFixed(4)) : v;
  return { mode, score: JSON.parse(JSON.stringify(score, round)) as unknown };
}

async function tau(args: BenchArgs): Promise<object> {
  const [{ name, pose }] = poses(args.pose, 'out-face') as [BenchPose];
  if (args.ref && name !== 'out-face') throw new Error('tau scores the out-face view only');
  // The score reads fine structure, which the dust target's divisor would average away.
  if (args.ref) await call('apply', { ...state, render: { ...state.render, dustDivisor: 1 } });
  const dir = outDir(args, 'tau');
  const { width, height } = await call('dust', pose, Number(args.size ?? SHOT_SIZE));
  const sum = column('dust');
  let max = 0;
  let total = 0;
  for (const v of sum) {
    total += v;
    if (v > max) max = v;
  }
  const path = resolve(dir, `${name}.f32`);
  const slicesPath = resolve(dir, `${name}.slices.f32`);
  writeFileSync(path, sum);
  writeFileSync(slicesPath, floats('dust'));
  const { outerRadius } = await call('ismMapGrid');
  return {
    path,
    slicesPath,
    width,
    height,
    mean: total / sum.length,
    max,
    ...(await scored(args, () => faceOnScoreImage(sum, width, pose, outerRadius))),
  };
}

async function exportMap(args: BenchArgs): Promise<object> {
  const { width, height } = await call('exportMap');
  const rgba = floats('map');
  // Alpha is the dust channel (see `GalaxyIsmMap`).
  const dust = new Float32Array(width * height);
  for (let i = 0; i < dust.length; i++) dust[i] = rgba[i * 4 + 3]!;
  const path = args.out ? String(args.out) : resolve(outDir({}, 'map'), 'dust.f32');
  const rgbaPath = path.replace(/(\.f32)?$/, '.rgba.f32');
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, dust);
  writeFileSync(rgbaPath, rgba);
  // Beside the floats, the grid that makes them a column map (`GalaxyDustColumnMap`).
  const { rMin, rMax } = await call('ismMapGrid');
  const grid = { az: width, rings: height, rMin, rMax };
  writeFileSync(path.replace(/(\.f32)?$/, '.json'), JSON.stringify(grid));
  const candidate = (): GalaxyDustColumnMap => ({ ...grid, column: dust });
  return { path, rgbaPath, width, height, ...(await scored(args, candidate)) };
}

/** Sets or clears the substitute, then reads the map back to show what the GPU holds. */
async function substitute(args: BenchArgs): Promise<object> {
  const path = args.path ? String(args.path) : null;
  // Same path, maybe new contents: go through the generated map so it is read again.
  if (path !== null && path === state.map) await call('apply', { ...state, map: null });
  const next = { ...state, map: path };
  await call('apply', next);
  await call('exportMap');
  state = next;
  if (!path) return { map: 'generated' };
  const held = floats('map');
  const bytes = readFileSync(path);
  const wanted = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
  const stride = wanted.length === held.length ? 1 : 4;
  let maxError = 0;
  for (let i = 0; i < wanted.length; i++) {
    // f16 storage: compare relative above 1, absolute below.
    const got = held[stride === 1 ? i : i * 4 + 3]!;
    const error = Math.abs(got - wanted[i]!) / Math.max(1, Math.abs(wanted[i]!));
    if (error > maxError) maxError = error;
  }
  return { map: path, verified: maxError < 2e-3, maxError };
}

/**
 * `--ab` is a second state patch, run alternately with the current state at each pose, so a
 * loaded machine moves both alike.
 */
async function perf(args: BenchArgs): Promise<object> {
  const list = poses(args.poses ?? args.pose, 'perf');
  const ab = args.ab as BenchArgs | undefined;
  const sides: BenchState[] = ab ? [state, merged(state, ab)] : [state];
  const runs = list.map(() => sides.map((): number[] => []));
  await withGpuLock(lockPath(args), LOCK_GRACE_MS, async () => {
    for (let round = 0; round < PERF_ROUNDS; round++) {
      for (const [p, { pose }] of list.entries()) {
        for (const [i, side] of sides.entries()) {
          if (sides.length > 1) await call('apply', side);
          runs[p]![i]!.push(median(await call('perf', pose)));
        }
      }
    }
  });
  const ms = (v: number): number => Number(v.toFixed(2));
  const report = (values: number[]): object => ({
    ms: ms(median(values)),
    spread: [ms(Math.min(...values)), ms(Math.max(...values))],
    ...(Math.abs(values[0]! - values.at(-1)!) > DRIFT_MS && { unreliable: true }),
  });
  const frameMs: Record<string, object> = {};
  list.forEach(({ name }, p) => {
    const [a, b] = runs[p]!;
    frameMs[name] = {
      ...report(a!),
      ...(b && { ab: report(b), delta: ms(median(b.map((v, i) => v - a![i]!))) }),
    };
  });
  return { rounds: PERF_ROUNDS, frameMs };
}

/** Elevation through edge-on, outside the disc; steady motion gives steady differences. */
async function sweepEdge(args: BenchArgs): Promise<object> {
  const frames = Number(args.frames ?? 24);
  const size = Number(args.size ?? SWEEP_SIZE);
  const span = (Number(args.degrees ?? 4) * Math.PI) / 180;
  const list: BenchPose[] = Array.from({ length: frames }, (_unused, i) => ({
    name: `edge-${String(i).padStart(2, '0')}`,
    pose: { az: 0.5, el: span - (2 * span * i) / (frames - 1), dist: 33, target: [0, 0, 0] },
  }));
  const dir = outDir(args, 'sweep-edge');
  await call('shots', list, size);
  const tiles = list.map(({ name }) => ({ label: name, path: resolve(dir, `${name}.png`) }));
  for (const { label, path } of tiles) await writePng(label, size, path);
  const diffs = list
    .slice(1)
    .map(({ name }, i) => meanAbsDiff(blobs.get(list[i]!.name)!, blobs.get(name)!));
  const sheet = resolve(dir, 'sheet.png');
  await writeContactSheet(tiles, sheet);
  const max = Math.max(...diffs);
  return {
    sheet,
    dir,
    maxDiff: max,
    medianDiff: median(diffs),
    popRatio: max / median(diffs),
    worstStep: diffs.indexOf(max),
    diffs: diffs.map((d) => Number(d.toFixed(5))),
  };
}

/** A frame's luminance, one byte a pixel. */
const luminance = (path: string): Promise<Buffer> =>
  sharp(path).removeAlpha().toColourspace('b-w').raw().toBuffer();

/** Frame, reference and eight times the change in error, for the worst frame and its neighbours. */
async function strip(
  dir: string,
  refDir: string,
  changes: readonly Float32Array[],
  worst: number,
  size: number,
): Promise<string> {
  const picked = [-2, -1, 0, 1].map((k) => Math.min(changes.length, Math.max(1, worst + k)));
  const tile = 420;
  const layers = await Promise.all(
    picked.flatMap((f, column) => {
      const name = `f${String(f).padStart(3, '0')}.png`;
      const change = Buffer.from(Uint8Array.from(changes[f - 1]!, (v) => Math.min(255, v * 8)));
      const rows = [
        sharp(resolve(dir, name)),
        sharp(resolve(refDir, name)),
        sharp(change, { raw: { width: size, height: size, channels: 1 } }),
      ];
      return rows.map(async (image, row) => ({
        input: await image.resize(tile, tile).png().toBuffer(),
        left: column * (tile + 4),
        top: row * (tile + 4),
      }));
    }),
  );
  const path = resolve(dir, 'strip.png');
  await sharp({
    create: { width: 4 * tile + 12, height: 3 * tile + 8, channels: 3, background: '#f00' },
  })
    .composite(layers)
    .png()
    .toFile(path);
  return path;
}

/** The turning paths' defaults: the owner's flicker view, 2.9 kpc from the centre, just over the disc. */
const TURN_VIEW = { az: 0.5, el: 0.04, dist: 1.72 } as const;
/** The bench camera's vertical field of view. */
const FOV_Y = Math.PI / 4;

/**
 * Frame-to-frame flicker along a camera path: `--path strafe` (a right-drag in the disc), `turn`
 * (the heading alone, scored by reprojection) or `orbit` (a drag about the centre). Frames are
 * live unless `--settled`; with `--ref <dir>` of the same path, their error's change against it.
 */
async function flicker(args: BenchArgs): Promise<object> {
  const size = Number(args.size ?? SHOT_SIZE);
  const path = String(args.path ?? 'strafe');
  const frames = Number(args.frames ?? 24);
  const el = Number(args.el ?? TURN_VIEW.el);
  const step = Number(args.step ?? 0.05);
  const list =
    path === 'strafe'
      ? strafePoses(
          Number(args.radius ?? 8),
          Number(args.height ?? 20),
          Number(args.speed ?? 5),
          frames,
        )
      : turnPoses(
          { az: TURN_VIEW.az, el, dist: Number(args.dist ?? TURN_VIEW.dist) },
          step,
          frames,
          path === 'turn',
        );
  const dir = outDir(args, 'flicker');
  await call('sequence', list, size, Boolean(args.settled));
  for (const { name } of list) await writePng(name, size, resolve(dir, `${name}.png`));
  const read = (from: string): Promise<Buffer[]> =>
    Promise.all(list.map(({ name }) => luminance(resolve(from, `${name}.png`))));
  const shown = await read(dir);
  const round = (v: number): number => Number(v.toFixed(3));
  const summary = ({
    mean,
    p99,
    worstFrame,
    worstMean,
  }: ReturnType<typeof changeStats>): object => ({
    mean: round(mean),
    p99,
    worstFrame,
    worstMean: round(worstMean),
  });
  const residual =
    path === 'turn'
      ? summary(changeStats(turnResiduals(shown, size, FOV_Y, el, (step * Math.PI) / 180)))
      : undefined;
  if (!args.ref) return { dir, frames: list.length, residual };
  const refDir = String(args.ref);
  const { changes, ...score } = flickerScore(shown, await read(refDir));
  const sheet = await strip(dir, refDir, changes, score.worstFrame, size);
  return { dir, strip: sheet, residual, ...summary(score) };
}

/** The summed column of an uploaded dust map. */
function column(key: string): Float32Array {
  const slices = floats(key);
  const sum = new Float32Array(slices.length / 4);
  for (let i = 0; i < sum.length; i++) {
    sum[i] = slices[i * 4]! + slices[i * 4 + 1]! + slices[i * 4 + 2]! + slices[i * 4 + 3]!;
  }
  return sum;
}

/** `frame` as it would look `factor` times closer to its centre, were nothing new to appear. */
async function magnified(frame: Buffer, size: number, factor: number): Promise<Buffer> {
  const width = Math.round(size / factor);
  const left = Math.floor((size - width) / 2);
  return sharp(frame, { raw: { width: size, height: size, channels: 4 } })
    .extract({ left, top: left, width, height: width })
    .resize(size, size)
    .raw()
    .toBuffer();
}

async function zoomRun(
  version: 'down' | 'disc',
  list: readonly BenchPose[],
  size: number,
  dir: string,
): Promise<object> {
  const frameMs: number[] = [];
  const contrast: number[][] = [];
  const tiles = [];
  // The first timing after a rebuild runs slow; spend it before the measured ones.
  await call('sweepStep', list[0]!.name, list[0]!.pose, size);
  for (const { name, pose } of list) {
    const step = await call('sweepStep', name, pose, size);
    frameMs.push(Number(step.frameMs.toFixed(2)));
    contrast.push(
      octaveContrast(column(`${name}.dust`), step.dustWidth).map((c) => Number(c.toFixed(4))),
    );
    const path = resolve(dir, `${name}.png`);
    await writePng(name, size, path);
    tiles.push({ label: `${name}  ${Math.round(pose.dist * 1666.7)} pc`, path });
  }
  // Timed again at the end: a gap means the machine moved under the sweep.
  const again = (await call('sweepStep', list[0]!.name, list[0]!.pose, size)).frameMs;
  const sheet = resolve(dir, `${version}-sheet.png`);
  await writeContactSheet(tiles, sheet);

  const diffs: number[] = [];
  const residuals: number[] = [];
  let jump = { step: 0, octave: 0, change: 0 };
  for (let i = 1; i < list.length; i++) {
    const [before, after] = [blobs.get(list[i - 1]!.name)!, blobs.get(list[i]!.name)!];
    diffs.push(meanAbsDiff(before, after));
    if (version === 'down') {
      const factor = list[i - 1]!.pose.dist / list[i]!.pose.dist;
      residuals.push(meanAbsDiff(await magnified(before, size, factor), after));
    }
    contrast[i]!.forEach((c, octave) => {
      const change = c - contrast[i - 1]![octave]!;
      if (Math.abs(change) > Math.abs(jump.change)) jump = { step: i - 1, octave, change };
    });
  }
  const summary = (values: number[]): object => ({
    max: Math.max(...values),
    worstStep: values.indexOf(Math.max(...values)),
    popRatio: Math.max(...values) / median(values),
    steps: values.map((v) => Number(v.toFixed(5))),
  });
  const drifted = Math.abs(again - frameMs[0]!) > DRIFT_MS;
  return {
    sheet,
    frameMs,
    ...(drifted && { unreliable: [frameMs[0], Number(again.toFixed(2))] }),
    diff: summary(diffs),
    ...(residuals.length > 0 && { zoomResidual: summary(residuals) }),
    contrastJump: jump,
    contrast,
  };
}

/** From 60 kpc to 50 pc off an arm, straight down and then tipping into the disc plane. */
async function sweepZoom(args: BenchArgs): Promise<object> {
  const frames = Number(args.frames ?? 24);
  const size = Number(args.size ?? SHOT_SIZE);
  const dir = outDir(args, 'sweep-zoom');
  const arm = await call('armPoint', ZOOM_RADIUS);
  const full: Record<string, object> = {};
  const brief: Record<string, object> = {};
  await withGpuLock(lockPath(args), LOCK_GRACE_MS, async () => {
    for (const version of ['down', 'disc'] as const) {
      const run = await zoomRun(version, zoomPoses(arm, frames, version), size, dir);
      full[version] = run;
      // The per-step tables go to the file; the reply stays readable.
      const { contrast, ...rest } = run as { contrast: number[][] };
      brief[version] = rest;
    }
  });
  const json = resolve(dir, 'zoom.json');
  writeFileSync(json, JSON.stringify(full));
  return { dir, json, size, ...brief };
}

/** `patch`'s tuning, render and galaxy merged over `base`; the map stays. */
function merged(base: BenchState, patch: BenchArgs): BenchState {
  return {
    ...base,
    tuning: mergeTuning(base.tuning, patch.tuning ?? {}),
    render: mergeTuning(base.render, patch.render ?? {}),
    galaxy: mergeTuning(base.galaxy, patch.galaxy ?? {}),
    preset: (patch.preset as string | undefined) ?? base.preset,
  };
}

/** Draws until the page's engine has nothing left to build. Source text, like `call`. */
const SETTLE_PAGE = `(async () => {
  const engine = window.__probeEngine;
  engine.setAutoRotate(false);
  const deadline = performance.now() + ${LINK_TIMEOUT_MS};
  let steps = 0;
  do {
    engine.step();
    await engine.bench.drain();
    await new Promise((r) => setTimeout(r, 2));
    if (performance.now() > deadline) throw new Error('the view did not settle');
  } while (++steps < 3 || !engine.bench.settled());
})()`;

/**
 * A workbench link drawn by the workbench itself, in a window of the link's size: the canvas
 * alone, without panels. `--frames N` with `--turn` or `--orbit` degrees sweeps around it.
 */
async function link(args: BenchArgs): Promise<object> {
  const { search, hash } = new URL(String(args.link), url);
  const params = new URLSearchParams(search);
  const screen = parseViewScreen(args.size ? String(args.size) : params.get('size')) ?? {
    width: 1600,
    height: 900,
    dpr: 2,
  };
  const frames = Number(args.frames ?? 1);
  const kind = args.orbit === undefined ? 'turn' : 'orbit';
  const step = Number(args.orbit ?? args.turn ?? 0.5);
  const dir = outDir(args, 'link');
  const view = await newPage(screen.width, screen.height, screen.dpr);
  const warnings: string[] = [];
  view.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text().slice(0, 600));
  });
  try {
    params.set('probeReadback', '');
    await view.goto(`${url}/?${params}${hash}`);
    await view.waitForFunction('window.__probeEngine !== undefined', undefined, {
      timeout: LINK_TIMEOUT_MS,
    });
    await view.evaluate(SETTLE_PAGE);
    const pose = await view.evaluate<ViewPose>('window.__probeEngine.getCamera()');
    const tiles: { label: string; path: string }[] = [];
    const pixels: Buffer[] = [];
    // The first frame is the link's own view.
    const sweep = turnPoses(pose, step, frames, kind === 'turn');
    for (const [i, frame] of sweep.entries()) {
      if (i > 0) {
        await view.evaluate(`window.__probeEngine.setView(${JSON.stringify(frame.pose)}, true)`);
        await view.evaluate(SETTLE_PAGE);
      }
      // Read in the task that draws: a presented WebGPU canvas is cleared.
      const data = await view.evaluate<string>(
        `window.__probeEngine.step(); document.querySelector('canvas').toDataURL('image/png')`,
      );
      const png = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
      const name = frames > 1 ? `frame-${String(i).padStart(2, '0')}` : 'view';
      const path = resolve(dir, `${name}.png`);
      writeFileSync(path, png);
      tiles.push({ label: `${name} ${(i * step).toFixed(2)} deg`, path });
      if (frames > 1) pixels.push(await sharp(png).ensureAlpha().raw().toBuffer());
    }
    const size = `${screen.width}x${screen.height}@${screen.dpr}`;
    const common = { dir, size, ...(warnings.length > 0 && { warnings }) };
    if (frames === 1) return { ...common, path: tiles[0]!.path };
    const sheet = resolve(dir, 'sheet.png');
    await writeContactSheet(tiles, sheet);
    const diffs = pixels.slice(1).map((after, i) => meanAbsDiff(pixels[i]!, after));
    return {
      ...common,
      sheet,
      popRatio: Math.max(...diffs) / median(diffs),
      diffs: diffs.map((d) => Number(d.toFixed(5))),
    };
  } finally {
    await view.context().close();
  }
}

const COMMANDS: Record<string, (args: BenchArgs) => Promise<object>> = {
  set: async (args) => {
    const next = merged(args.reset ? { ...EMPTY_STATE, map: state.map } : state, args);
    const settleMs = await call('apply', next);
    state = next;
    return { settleMs: Math.round(settleMs), state };
  },
  map: substitute,
  export: exportMap,
  transmit,
  shot,
  same,
  tau,
  perf,
  'sweep-edge': sweepEdge,
  'sweep-zoom': sweepZoom,
  link,
  flicker,
};

/** The GPU timing lock file, from the caller's environment or this process's. */
function lockPath(args: BenchArgs): string | undefined {
  return (args.lock as string | undefined) || process.env.BENCH_GPU_LOCK || undefined;
}

async function run(cmd: string, args: BenchArgs): Promise<object> {
  lastActivity = Date.now();
  const start = Date.now();
  if (cmd === 'stop') return { ok: true, stopped: port };
  const command = COMMANDS[cmd];
  if (!command) return { ok: false, error: `unknown command ${cmd}` };
  errors = [];
  blobs.clear();
  try {
    // Someone else's timing is running: stay off the GPU.
    const lock = lockPath(args);
    if (lock && !TIMED_COMMANDS.includes(cmd)) await waitForGpuLock(lock);
    const booted = await ensurePage();
    const bootMs = booted ? Date.now() - start : undefined;
    await call('apply', state);
    const result = await command(args);
    const ms = Date.now() - start;
    return { ok: true, ms, bootMs, ...result, ...(errors.length > 0 && { errors }) };
  } catch (error) {
    const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
    return { ok: false, ms: Date.now() - start, error: message, errors };
  } finally {
    lastActivity = Date.now();
  }
}

function status(): object {
  return { ok: true, url, pid: process.pid, ready, booted: !stale, revision, state };
}

let queue: Promise<unknown> = Promise.resolve();
function enqueue(cmd: string, args: BenchArgs): Promise<object> {
  const reply = queue.then(() => run(cmd, args));
  queue = reply;
  return reply;
}

/** For `watch`: answers when a loaded source changes. Not activity, so a forgotten watch expires. */
async function waitForSave({ since }: BenchArgs): Promise<object> {
  while (revision === since) await new Promise((r) => setTimeout(r, 100));
  // Let a multi-file save finish.
  await new Promise((r) => setTimeout(r, 200));
  return { revision };
}

async function shutdown(): Promise<void> {
  // A loaded machine can leave the browser's close pending; process exit reaps it.
  await withTimeout(browser.close(), 5000, 'closing the browser').catch(() => {});
  process.exit(0);
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void shutdown());
setInterval(() => {
  if (Date.now() - lastActivity > IDLE_MS) void shutdown();
}, 60_000);

// Boot now, so the first command finds it warm; a broken tree is reported by that command.
console.log(JSON.stringify(await enqueue('set', {})));
ready = true;
