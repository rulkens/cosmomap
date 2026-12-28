/**
 * compareReferenceGalaxy — renders presets face-on at the reference picture's scale on a running
 * bench, writes `sheet.jpg` (reference, then each preset) and prints similarity numbers. All local.
 * Usage: npx tsx tools/galaxy-dust/compareReferenceGalaxy.ts <job.json> <preset.json>…
 * (a `ReferenceFitJob`)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

import type { ReferenceFitJob } from './@types/ReferenceFitJob';
import { benchView } from './utils/benchView';
import { discSquare } from './utils/discSquare';
import { presetRadius } from './utils/presetRadius';

const [jobPath, ...presets] = process.argv.slice(2);
const job = JSON.parse(readFileSync(jobPath!, 'utf8')) as ReferenceFitJob;
mkdirSync(job.work, { recursive: true });
const SIZE = 1000;
/** Block sizes the brightness correlation is taken at, kpc. */
const SCALES_KPC = [2, 0.5, 0.15];
/** Share of the guide radius the numbers cover; beyond it the picture is black sky. */
const SCORED = 0.9;

const [cx, cy] = job.centrePx;
const half = Math.round(job.radiusPx);
// Shown as it is; the numbers below leave the masked patches out.
const square = await discSquare(job.image, job.centrePx, half);
const reference = await sharp(square).resize(SIZE, SIZE).removeAlpha().png().toBuffer();

function bench(...args: string[]): void {
  const argv = ['run', '-s', 'galaxy-renderer:bench', '--', ...args, '--port', `${job.port}`];
  execFileSync('npm', argv, { encoding: 'utf8' });
}

const images: { name: string; png: Buffer }[] = [{ name: 'reference', png: reference }];
for (const path of presets) {
  const preset = JSON.parse(readFileSync(path, 'utf8'));
  const file = (key: string, value: unknown) => {
    const to = join(job.work, `${key}.json`);
    writeFileSync(to, JSON.stringify(value));
    return to;
  };
  bench(
    'set',
    '--reset',
    '--tuning',
    file('tuning', preset.f),
    '--galaxy',
    file('galaxy', preset.p),
    '--render',
    file('render', preset.r),
  );
  bench(
    'shot',
    '--poses',
    benchView(presetRadius(job.radiusKpc)),
    '--size',
    `${SIZE}`,
    '--out',
    job.work,
  );
  images.push({ name: preset.name, png: readFileSync(join(job.work, 'view.png')) });
}

const linearise = (v: number) =>
  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
function lab(r: number, g: number, b: number): [number, number, number] {
  const [lr, lg, lb] = [linearise(r), linearise(g), linearise(b)];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / 0.95047);
  const y = f(0.2126 * lr + 0.7152 * lg + 0.0722 * lb);
  const z = f((0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** `png` area-averaged to blocks of `kpc`, the cells inside the scored disc and off the masks. */
async function blocks(png: Buffer, kpc: number): Promise<number[][]> {
  const side = Math.round((2 * job.radiusKpc) / kpc);
  const raw = await sharp(png)
    .resize(side, side, { kernel: 'cubic' })
    .removeAlpha()
    .raw()
    .toBuffer();
  const out: number[][] = [];
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const u = ((x + 0.5) / side) * 2 - 1;
      const v = ((y + 0.5) / side) * 2 - 1;
      const masked = job.maskPx.some(
        ([mx, my, r]) => Math.hypot(u - (mx! - cx) / half, v - (my! - cy) / half) < r! / half,
      );
      if (Math.hypot(u, v) > SCORED || masked) continue;
      const i = (y * side + x) * 3;
      out.push([raw[i]!, raw[i + 1]!, raw[i + 2]!]);
    }
  }
  return out;
}

const logLum = ([r, g, b]: number[]) =>
  Math.log10(0.2126 * linearise(r!) + 0.7152 * linearise(g!) + 0.0722 * linearise(b!) + 0.001);
function correlation(a: number[], b: number[]): number {
  const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const [ma, mb] = [mean(a), mean(b)];
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < a.length; i++) {
    ab += (a[i]! - ma) * (b[i]! - mb);
    aa += (a[i]! - ma) ** 2;
    bb += (b[i]! - mb) ** 2;
  }
  return ab / Math.sqrt(aa * bb);
}
/** Correlation of what is left once each ring's mean is taken out: arms and lanes, not the profile. */
function detail(values: number[], rings: number[]): number[] {
  const sum = new Map<number, [number, number]>();
  values.forEach((v, i) => {
    const [s, n] = sum.get(rings[i]!) ?? [0, 0];
    sum.set(rings[i]!, [s + v, n + 1]);
  });
  return values.map((v, i) => v - sum.get(rings[i]!)![0] / sum.get(rings[i]!)![1]);
}
function ringsOf(kpc: number): number[] {
  const side = Math.round((2 * job.radiusKpc) / kpc);
  const out: number[] = [];
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const u = ((x + 0.5) / side) * 2 - 1;
      const v = ((y + 0.5) / side) * 2 - 1;
      const masked = job.maskPx.some(
        ([mx, my, r]) => Math.hypot(u - (mx! - cx) / half, v - (my! - cy) / half) < r! / half,
      );
      if (Math.hypot(u, v) <= SCORED && !masked) out.push(Math.floor(Math.hypot(u, v) * 20));
    }
  }
  return out;
}

for (const { name, png } of images.slice(1)) {
  const scores: string[] = [];
  for (const kpc of SCALES_KPC) {
    const [a, b] = [
      (await blocks(reference, kpc)).map(logLum),
      (await blocks(png, kpc)).map(logLum),
    ];
    const rings = ringsOf(kpc);
    scores.push(
      `${kpc} kpc: r=${correlation(a, b).toFixed(3)} (rings removed ${correlation(detail(a, rings), detail(b, rings)).toFixed(3)})`,
    );
  }
  const [a, b] = [await blocks(reference, 0.5), await blocks(png, 0.5)];
  let delta = 0;
  let chroma = 0;
  a.forEach((pixel, i) => {
    const p = lab(pixel[0]!, pixel[1]!, pixel[2]!);
    const q = lab(b[i]![0]!, b[i]![1]!, b[i]![2]!);
    delta += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / a.length;
    chroma += Math.hypot(p[1] - q[1], p[2] - q[2]) / a.length;
  });
  console.log(
    `${name}\n  ${scores.join('\n  ')}\n  mean dE76 ${delta.toFixed(1)}, chroma only ${chroma.toFixed(1)}`,
  );
}

const PANEL = 1100;
const sheet = await Promise.all(
  images.map(async ({ name, png }, i) => ({
    input: await sharp(png)
      .resize(PANEL, PANEL)
      .composite([
        {
          input: Buffer.from(
            `<svg width="${PANEL}" height="${PANEL}"><text x="20" y="40" font-family="sans-serif" font-size="30" fill="#fff">${name}</text></svg>`,
          ),
        },
      ])
      .png()
      .toBuffer(),
    left: i * (PANEL + 8),
    top: 0,
  })),
);
const out = join(job.work, '..', 'sheet.jpg');
await sharp({
  create: {
    width: images.length * (PANEL + 8) - 8,
    height: PANEL,
    channels: 3,
    background: '#555',
  },
})
  .composite(sheet)
  .jpeg({ quality: 90 })
  .toFile(out);
console.log('sheet', out);
