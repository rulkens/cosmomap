/**
 * probePaintedPicture — the painter of drawn arms on a real GPU, headless: the pinned picture
 * (`netpaint/paintedReference.json`, from the CPU painter it replaced), what a drawn arm and bar must
 * look like, and what the maps made from a picture must keep. Usage: npx tsx tools/galaxy-dust/probePaintedPicture.ts
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

import { invented } from '../../tests/layers/milkyWay/field/drawnArms/inventedSpiral';
import { drawnArmsRequestOf } from '../../src/layers/milkyWay/field/drawnArms/utils/drawnArmsRequestOf';

import type { PaintArm } from '../../src/layers/milkyWay/field/drawnArms/@types/PaintArm';
import type { PaintDescription } from '../../src/layers/milkyWay/field/drawnArms/@types/PaintDescription';
import { launchChromium } from '../utils/browser/launchChromium';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
// A channel of the pinned picture, and its numbers' rounding.
const TOLERANCE = 1e-3;
const SIDE = 256;

async function main(): Promise<void> {
  const reference = readFileSync(`${REPO}tools/galaxy-dust/netpaint/paintedReference.json`, 'utf8');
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
    const failures = await page.evaluate(
      async ({ root, referenceJson, request, side, tolerance }) => {
        const load = (path: string) => import(/* @vite-ignore */ `${root}${path}`);
        const folder = 'src/layers/milkyWay/field/drawnArms/';
        const { createDrawnArmsRenderer } = await load(`${folder}render/drawnArmsRenderer.ts`);
        const { encodePaint } = await load(`${folder}render/encode/encodePaint.ts`);
        const { compilePipeline } = await load(
          'packages/shared/src/services/gpu/pipelines/compilePipeline.ts',
        );
        const { ready } = await load('src/services/gpu/ready.ts');
        const { packPainting } = await load(`${folder}paint/packPainting.ts`);
        const adapter = (await navigator.gpu.requestAdapter())!;
        const device = await adapter.requestDevice();
        const failures: string[] = [];
        device.onuncapturederror = (event) => failures.push(event.error.message);
        const net = createDrawnArmsRenderer(device);
        await Promise.all(
          Object.values(net.pipelines).map((spec) => compilePipeline(device, spec).promise),
        );
        const painter = ready(device, net)!;
        /** Eight channels a cell, `cells`² of them. */
        const paint = async (d: PaintDescription, cells: number) => {
          const size = cells * cells * 32;
          const staging = device.createBuffer({
            size,
            usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
          });
          const encoder = device.createCommandEncoder();
          encodePaint(encoder, painter, packPainting(d, 25), cells);
          encoder.copyBufferToBuffer(painter.resources.picture.current!, 0, staging, 0, size);
          device.queue.submit([encoder.finish()]);
          await staging.mapAsync(GPUMapMode.READ);
          const picture = new Float32Array(staging.getMappedRange().slice(0));
          staging.destroy();
          return picture;
        };
        const check = (holds: boolean, what: string) => {
          if (!holds) failures.push(what);
        };

        const pinned = JSON.parse(referenceJson);
        const got = await paint(pinned.description, pinned.side);
        for (let c = 0; c < 8; c++) {
          let worst = 0;
          for (let i = c; i < got.length; i += 8) {
            worst = Math.max(worst, Math.abs(got[i]! - pinned.picture[i]));
          }
          console.log(`pinned picture, channel ${c}: ${worst.toExponential(2)}`);
          check(worst < tolerance, `channel ${c} left the pinned picture`);
        }

        const flat = (n: number, value: number) => Array.from({ length: n }, () => value);
        /** An arc at `radius` from angle 0, `turn` radians long. */
        const arc = (turn: number, n: number, radius = 0.5): PaintArm => ({
          a: Array.from({ length: n }, (_, i) => (turn * i) / (n - 1)),
          u: flat(n, Math.log(radius)),
          lw: flat(n, Math.log(0.094)),
          dw: flat(n, 0),
          ay: flat(n, 1),
          ao: flat(n, 1),
          ad: flat(n, 1),
          off: flat(n, 0),
          main: true,
        });
        const disc = (arms: PaintArm[], end = 0.9): PaintDescription => ({
          arms,
          py: flat(16, 0),
          po: flat(16, 0),
          pd: flat(16, 0),
          kc: 0,
          lop: flat(72, 0),
          end: [end, Math.log(0.07), 0, 0, 0, 0, 0],
        });
        const value = (picture: Float32Array, channel: number, x: number, y: number) => {
          const cell = (v: number) => Math.round(((v + 1) / 2) * side - 0.5);
          return picture[8 * (cell(y) * side + cell(x)) + channel]!;
        };
        /** The dust (channel 0), young (1) or old (2) light there, out of its square-root code. */
        const read = (picture: Float32Array, channel: number, x: number, y: number) =>
          value(picture, channel, x, y) ** 2 - 1e-4;
        const polar = (angle: number, r: number) => [r * Math.cos(angle), r * Math.sin(angle)];

        // 0.4 of the disc's radius, about four of its widths.
        const short = arc(0.8, 6);
        /** The young light an arm adds at `angle`, as a share of the bare disc's at its radius. */
        const added = async (arm: PaintArm, angle: number) => {
          const picture = await paint(disc([arm]), side);
          const at = (a: number) => read(picture, 1, ...(polar(a, 0.5) as [number, number]));
          return at(angle) / at(angle + Math.PI) - 1;
        };
        const middle = await added(short, 0.4);
        check(
          middle / (await added(arc(3, 20), 1.5)) > 0.95,
          'a short arm is fainter than a long one',
        );
        check((await added(short, -0.1)) < 0.3 * middle, 'a short arm does not trail off');
        const beside = await paint(disc([arc(3, 20, 0.8), short]), side);
        const onShort = polar(0.4, 0.5) as [number, number];
        check(
          Math.abs(value(beside, 7, ...onShort)) < 0.1,
          'a short arm is not stated to the quilt beside a long one',
        );

        const outside = await paint(disc([arc(1.9, 20, 0.8)], 0.3), side);
        const onArm = read(outside, 1, ...(polar(1, 0.8) as [number, number]));
        const offArm = read(outside, 1, ...(polar(4, 0.8) as [number, number]));
        check(onArm > 0.05 && offArm < 0.01 * onArm, 'an arm past the disc’s end is lost');
        // A window that shut every disc at .99 made its outline a circle.
        const rim = await paint(disc([], 0.78), side);
        check(read(rim, 2, 0.99, 0) > 0.02, 'a window is laid over the disc’s rim');

        // One arm from the bar's end outwards, `wind` the way it turns, and a bar along x.
        const length = 0.3;
        const barred = (wind: number, bar: boolean): PaintDescription => {
          const arm = arc(wind * 3.8, 20);
          const u = Array.from({ length: 20 }, (_, i) => Math.log(length) + i * 0.05);
          return {
            ...disc([{ ...arm, u, lw: flat(20, Math.log(0.05)) }], 0.78),
            ...(bar && { bar: { angle: 0, length, ratio: 0.4 } }),
          };
        };
        for (const wind of [1, -1]) {
          const picture = await paint(barred(wind, true), side);
          const dust = (u: number, v: number) => read(picture, 0, u * length, wind * v * length);
          check(
            dust(0.6, -0.15) > 2 * dust(0.6, 0.15) && dust(-0.6, 0.15) > 2 * dust(-0.6, -0.15),
            `a bar's dust lanes are not on its leading side (winding ${wind})`,
          );
        }
        const [barOn, barOff] = [
          await paint(barred(1, true), side),
          await paint(barred(1, false), side),
        ];
        const excess = (u: number) =>
          read(barOn, 2, u * length, 0) / read(barOff, 2, u * length, 0) - 1;
        check(excess(0.8) > 0.7 * excess(0.2), 'a bar’s old light does not reach its ends');

        const { createDustPatchesRenderer } = await load(
          'src/layers/milkyWay/field/dustPatches/render/dustPatchesRenderer.ts',
        );
        const { generateDrawnMaps } = await load(
          'src/layers/milkyWay/field/dustPatches/render/jobs/generateDrawnMaps.ts',
        );
        const { dustPatchesSideOf } = await load(
          'src/layers/milkyWay/field/dustPatches/utils/dustPatchesSideOf.ts',
        );
        const { fetchPaintTemplates } = await load(`${folder}utils/fetchPaintTemplates.ts`);
        const { describeArms } = await load(`${folder}utils/describeArms.ts`);
        const { decodeGalaxyMap } = await load('src/utils/galaxy/decodeGalaxyMap.ts');
        const patches = createDustPatchesRenderer(device);
        const cells: number = dustPatchesSideOf(request.radiusKpc);
        const centre = (i: number) => ((i + 0.5) * 2) / cells - 1;
        const places = Array.from({ length: cells * cells }, (_, i) => {
          const [x, y] = [centre(i % cells), centre(Math.floor(i / cells))];
          return { x, y, r: Math.hypot(x, y) };
        });
        const mapsOf = async (changes: object) => {
          const maps = await generateDrawnMaps(
            patches,
            net,
            { ...request, ...changes },
            {
              coarse: 1,
            },
          );
          return {
            dust: decodeGalaxyMap(maps.dust, 'light') as Float32Array,
            old: decodeGalaxyMap(maps.old, 'light') as Float32Array,
          };
        };
        const meanWhere = (values: ArrayLike<number>, holds: (cell: number) => boolean) => {
          let [sum, count] = [0, 0];
          places.forEach((_, i) => {
            if (holds(i)) [sum, count] = [sum + values[i]!, count + 1];
          });
          return sum / count;
        };

        // The quilt lays its own clumps; a bar must not wear them.
        const bar = { angle: 0, length: 0.4, ratio: 0.4 };
        const { dust: smooth } = await mapsOf({ bar, rings: null });
        const steps = Float32Array.from(smooth, (v, i) => Math.abs(v - (smooth[i + 1] ?? v)));
        const within = ({ x, y }: { x: number; y: number }) =>
          (x / bar.length) ** 6 + (y / (bar.ratio * bar.length)) ** 6;
        const onBar = (i: number) => within(places[i]!) < 0.2;
        const beyondBar = (i: number) => places[i]!.r < bar.length && within(places[i]!) > 8;
        const rough = (where: (cell: number) => boolean) =>
          meanWhere(steps, where) / meanWhere(smooth, where);
        console.log(
          `roughness of dust: ${rough(onBar).toFixed(3)} on a bar, ${rough(beyondBar).toFixed(3)} beside it`,
        );
        check(rough(onBar) < 0.5 * rough(beyondBar), 'a bar wears the quilt’s clumps');

        // A falling profile with a step at half the radius, each channel on its own map's rings.
        const said = (r: number) => Math.exp(-r / 0.3) * (r < 0.5 ? 2 : 1);
        const profile = (n: number) =>
          Array.from({ length: n }, (_, i) => said(0.02 ** (1 - (i + 0.5) / n)));
        const rings = {
          rMin: 0.02,
          dust: profile(128),
          young: profile(64),
          old: profile(96),
          colour: flat(48, 0),
        };
        const held = await mapsOf({ bar: null, rings });
        const ring = (values: ArrayLike<number>, r: number) =>
          meanWhere(values, (i) => Math.abs(places[i]!.r - r) < 0.05);
        const profiled = places.map(({ r }) => said(r));
        const wanted = ring(profiled, 0.35) / ring(profiled, 0.65);
        for (const key of ['dust', 'old'] as const) {
          const ratio = ring(held[key], 0.35) / ring(held[key], 0.65);
          console.log(`measured rings, ${key}: ${ratio.toFixed(2)} for ${wanted.toFixed(2)}`);
          check(Math.abs(ratio / wanted - 1) < 0.1, `${key} does not follow the measured rings`);
        }

        // In each ring the arm cells and the others keep the painted light.
        const { old } = await mapsOf({ bar: null, rings: null });
        const templates = await fetchPaintTemplates();
        const picture = await paint(describeArms(request, templates), cells);
        const painted = places.map((_, i) => Math.max(picture[8 * i + 2]! ** 2 - 1e-4, 0));
        // light.wesl's weight of a cell's nearness to an arm, HELD_WIDTHS 0.3.
        const armAt = (i: number) => Math.exp(-((picture[8 * i + 7]! / 0.3) ** 2));
        const annulus = (i: number) => Math.abs(places[i]!.r - 0.5) < 0.15;
        const contrast = (values: ArrayLike<number>) =>
          meanWhere(values, (i) => annulus(i) && armAt(i) > 0.5) /
          meanWhere(values, (i) => annulus(i) && armAt(i) < 0.1);
        console.log(
          `old light on the arms over off them: ${contrast(painted).toFixed(3)} painted, ${contrast(old).toFixed(3)} in the maps`,
        );
        check(Math.abs(contrast(old) / contrast(painted) - 1) < 0.1, 'the arms’ light is not held');
        return failures;
      },
      {
        root: `/@fs${REPO}`,
        referenceJson: reference,
        request: drawnArmsRequestOf(invented('Sbc'))!,
        side: SIDE,
        tolerance: TOLERANCE,
      },
    );
    console.log(failures.length ? `FAIL\n${failures.join('\n')}` : 'PASS');
    if (failures.length) process.exitCode = 1;
  } finally {
    await browser.close();
    await server.close();
  }
}

await main();
