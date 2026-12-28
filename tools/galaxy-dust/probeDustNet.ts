/**
 * probeDustNet — the engine's dust refiner, headless, against PyTorch's output of the same
 * weights (`dustNet/parity.json`), plus its two promises: every guide cell keeps its mean, and a
 * seed gives the same map twice. `--time <lock>` also prints each submit's time, holding the
 * GPU timing lock. Usage: npx tsx tools/galaxy-dust/probeDustNet.ts [--time <lockfile>]
 */
import { readFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

import { launchChromium } from '../utils/browser/launchChromium';
import { withGpuLock } from '../galaxy-renderer/bench/utils/withGpuLock';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
// Relative to PyTorch: float32 sums on two different devices.
const MEAN_TOLERANCE = 1e-4;
const CELL_TOLERANCE = 1e-2; // of value + the map's mean
const CONSERVE_TOLERANCE = 1e-4;

async function main(): Promise<void> {
  const lock = process.argv.includes('--time')
    ? process.argv[process.argv.indexOf('--time') + 1]
    : undefined;
  const fixture = readFileSync(`${REPO}tools/galaxy-dust/dustNet/parity.json`, 'utf8');
  const server = await createServer({
    configFile: `${REPO}tools/galaxy-renderer/vite.config.ts`,
    server: { port: 0, hmr: false },
    logLevel: 'error',
  });
  await server.listen();
  const url = server.resolvedUrls!.local[0]!;
  const browser = await launchChromium();
  try {
    const page = await browser.newPage();
    page.on('console', (message) => {
      if (message.type() !== 'debug') console.log('page:', message.text().slice(0, 400));
    });
    await page.route('**/probe.html', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    );
    await page.goto(`${url}probe.html`);
    // tsx wraps named functions in a Node-only helper.
    await page.addScriptTag({ content: 'var __name = (f) => f;' });
    const result = await withGpuLock(lock, 4000, async () => {
      const load = loadavg()[0]!;
      const run = await page.evaluate(
        async ({ root, fixtureJson }) => {
          const load = (path: string) => import(/* @vite-ignore */ `${root}${path}`);
          const folder = 'src/layers/milkyWay/field/dustNet/';
          const { createDustNetRenderer } = await load(`${folder}render/dustNetRenderer.ts`);
          const { buildDustColumn } = await load(`${folder}render/jobs/buildDustColumn.ts`);
          const { dustNetInputsOf } = await load(`${folder}utils/dustNetInputsOf.ts`);
          const { resourcesFor } = await load('src/services/gpu/resources/resourcesFor.ts');
          const fx = JSON.parse(fixtureJson);
          const adapter = (await navigator.gpu.requestAdapter())!;
          const device = await adapter.requestDevice();
          const errors: string[] = [];
          device.onuncapturederror = (event) => errors.push(event.error.message);
          const bytes = Uint8Array.from(atob(fx.guide), (c) => c.charCodeAt(0));
          const az = 192;
          const rings = 64;
          const request = {
            guide: { az, rings, column: Float32Array.from(bytes, (b) => (b / 255) ** 2) },
            rMin: 0.02,
            rMax: 1,
            seed: fx.seed,
            radiusKpc: fx.radiusKpc,
            gridMin: 0.02,
            gridMax: 1,
            outerRadius: 1,
          };
          const net = createDustNetRenderer(device);
          const submits: number[] = [];
          const submit = device.queue.submit.bind(device.queue);
          const done = device.queue.onSubmittedWorkDone.bind(device.queue);
          let sent = 0;
          device.queue.submit = (buffers) => {
            sent = performance.now();
            submit(buffers);
          };
          device.queue.onSubmittedWorkDone = async () => {
            await done();
            submits.push(performance.now() - sent);
          };
          const read = async (slot: 'a' | 'b') => {
            await buildDustColumn(
              net,
              dustNetInputsOf(request),
              slot,
              new AbortController().signal,
            );
            const { column } = resourcesFor(device, net.resources.results, slot);
            const staging = device.createBuffer({
              size: column.size,
              usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
            });
            const encoder = device.createCommandEncoder();
            encoder.copyBufferToBuffer(column, 0, staging, 0, column.size);
            submit([encoder.finish()]);
            await staging.mapAsync(GPUMapMode.READ);
            return new Float32Array(staging.getMappedRange().slice(0));
          };
          const first = await read('a');
          const times = [...submits];
          const second = await read('b');
          const repeatable = first.every((v, i) => v === second[i]);

          let mean = 0;
          for (const v of fx.values) mean += v / fx.values.length;
          let diff = 0;
          let worst = 0;
          fx.cells.forEach((cell: number, i: number) => {
            const d = Math.abs(first[cell]! - fx.values[i]);
            diff += d / fx.values.length;
            worst = Math.max(worst, d / (fx.values[i] + mean));
          });

          const guide = dustNetInputsOf(request).guide as Float32Array;
          const childArea = (row: number) => 0.02 ** (-2 * (row / 512));
          let drift = 0;
          for (let y = 0; y < rings; y++) {
            for (let x = 0; x < az; x++) {
              let sum = 0;
              let area = 0;
              for (let j = 0; j < 8; j++) {
                for (let i = 0; i < 8; i++) {
                  const w = childArea(y * 8 + j);
                  sum += w * first[(y * 8 + j) * 1536 + x * 8 + i]!;
                  area += w;
                }
              }
              drift = Math.max(drift, Math.abs(sum / area - guide[y * az + x]!));
            }
          }
          const info = adapter.info;
          return {
            errors,
            gpu: `${info.vendor} ${info.architecture}`,
            meanDiff: diff / mean,
            worst,
            drift,
            repeatable,
            times,
          };
        },
        { root: `/@fs${REPO}`, fixtureJson: fixture },
      );
      return { ...run, load, loadAfter: loadavg()[0]! };
    });
    const { times, errors, ...verdict } = result;
    const sorted = [...times].sort((a, b) => a - b);
    console.log(verdict);
    console.log(
      `submits ${times.length}: total ${times.reduce((a, b) => a + b, 0).toFixed(1)} ms, ` +
        `median ${sorted[sorted.length >> 1]!.toFixed(2)}, worst ${sorted.at(-1)!.toFixed(2)}`,
    );
    const failures = [
      ...errors,
      ...(verdict.meanDiff > MEAN_TOLERANCE ? ['mean difference over tolerance'] : []),
      ...(verdict.worst > CELL_TOLERANCE ? ['a cell over tolerance'] : []),
      ...(verdict.drift > CONSERVE_TOLERANCE ? ['a guide cell lost its mean'] : []),
      ...(verdict.repeatable ? [] : ['two builds differ']),
    ];
    console.log(failures.length ? `FAIL\n${failures.join('\n')}` : 'PASS');
    if (failures.length) process.exitCode = 1;
  } finally {
    await browser.close();
    await server.close();
  }
}

await main();
