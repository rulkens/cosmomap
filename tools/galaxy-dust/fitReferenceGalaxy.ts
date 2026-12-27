/**
 * fitReferenceGalaxy — a face-on picture of a disc galaxy to a workbench preset and its light
 * measurement. The light is the picture over the dust's transmission (`bench transmit`), cell by
 * cell, never fitted to renders, which grows noise; the dust guide is read from its dark threads.
 * Usage: npx tsx tools/galaxy-dust/fitReferenceGalaxy.ts <job.json> (a `ReferenceFitJob`)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

import { MILKY_WAY_GALAXY_PARAMS } from '../../src/data/milkyWay/milkyWayGalaxyParams';
import { buildDustLibrary } from '../../src/layers/milkyWay/field/dustGen/guide/buildDustLibrary';
import { completeDustGuide } from '../../src/layers/milkyWay/field/dustGen/guide/completeDustGuide';
import { encodeDustGuide } from '../../src/layers/milkyWay/field/dustGen/guide/encodeDustGuide';
import { splitDustGuide } from '../../src/layers/milkyWay/field/dustGen/guide/splitDustGuide';
import { DUST_SCALE_RATIO } from '../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../src/layers/milkyWay/field/mixture/utils/galaxyFieldMixture';
import type { GalaxyLightGuide } from '../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import { structureFromTrace } from '../../src/layers/milkyWay/field/structure/utils/structureFromTrace';
import type { GalaxyCurve } from '../../src/@types/galaxy/GalaxyCurve';
import type { LinearRgbPlanes } from './@types/LinearRgbPlanes';
import type { GalaxyMeasurements } from './@types/GalaxyMeasurements';
import type { ReferenceFitJob } from './@types/ReferenceFitJob';
import { MEASURED_WARPS } from './measuredWarps.constants';
import { discSquare } from './utils/discSquare';
import { guideLightValues } from './utils/guideLightValues';
import { presetRadius } from './utils/presetRadius';

const job = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as ReferenceFitJob;
mkdirSync(job.work, { recursive: true });
const SIZE = 1000;
// The grid `bench transmit` writes, so a cell's light divides by that cell's transmission.
const AZ = 768;
const RINGS = 384;
const R_MIN = 0.02;
const DUST_AZ = 192;
const DUST_RINGS = 64;
const DUST_R_MIN = 0.02;

/** The disc's square (±radius) at `size`, linear by gamma 2.2, masked patches filled from around them. */
async function reference(size: number): Promise<LinearRgbPlanes> {
  const [cx, cy] = job.centrePx;
  const half = Math.round(job.radiusPx);
  const meta = await sharp(job.image).metadata();
  const raw = await sharp(job.image).removeAlpha().raw().toBuffer();
  for (const [mx, my, r] of job.maskPx) {
    const reach = Math.hypot(mx - cx, my - cy);
    const turn = (2.4 * r) / reach;
    for (let y = Math.max(0, my - r); y < Math.min(meta.height!, my + r); y++) {
      for (let x = Math.max(0, mx - r); x < Math.min(meta.width!, mx + r); x++) {
        if (Math.hypot(x - mx, y - my) > r) continue;
        const angle = Math.atan2(y - cy, x - cx) + turn;
        const from = Math.hypot(x - cx, y - cy);
        const u = Math.round(cx + from * Math.cos(angle));
        const v = Math.round(cy + from * Math.sin(angle));
        raw.copy(
          raw,
          (y * meta.width! + x) * 3,
          (v * meta.width! + u) * 3,
          (v * meta.width! + u) * 3 + 3,
        );
      }
    }
  }
  const square = await discSquare(
    { data: raw, width: meta.width!, height: meta.height! },
    job.centrePx,
    half,
  );
  return linear(await sharp(square).resize(size, size).removeAlpha().raw().toBuffer(), size);
}

function linear(raw: Buffer, size: number): LinearRgbPlanes {
  return [0, 1, 2].map((c) => {
    const out = new Float32Array(size * size);
    for (let i = 0; i < out.length; i++) out[i] = (raw[i * 3 + c]! / 255) ** 2.2;
    return out;
  }) as unknown as LinearRgbPlanes;
}

/** Separable max then min over a (2r+1) square: fills dark threads narrower than it. */
function closing(image: Float32Array, size: number, radius: number): Float32Array {
  const pass = (from: Float32Array, pick: (a: number, b: number) => number, dx: boolean) => {
    const to = new Float32Array(from.length);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let value = from[y * size + x]!;
        for (let k = -radius; k <= radius; k++) {
          const u = dx ? Math.min(size - 1, Math.max(0, x + k)) : x;
          const v = dx ? y : Math.min(size - 1, Math.max(0, y + k));
          value = pick(value, from[v * size + u]!);
        }
        to[y * size + x] = value;
      }
    }
    return to;
  };
  return pass(
    pass(pass(pass(image, Math.max, true), Math.max, false), Math.min, true),
    Math.min,
    false,
  );
}

function blur(image: Float32Array, size: number, sigma: number): Float32Array {
  const radius = Math.ceil(2.5 * sigma);
  const kernel = Array.from({ length: 2 * radius + 1 }, (_, i) =>
    Math.exp(-((i - radius) ** 2) / (2 * sigma ** 2)),
  );
  const norm = kernel.reduce((a, b) => a + b, 0);
  const pass = (from: Float32Array, dx: boolean) => {
    const to = new Float32Array(from.length);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const u = dx ? Math.min(size - 1, Math.max(0, x + k)) : x;
          const v = dx ? y : Math.min(size - 1, Math.max(0, y + k));
          sum += from[v * size + u]! * kernel[k + radius]!;
        }
        to[y * size + x] = sum / norm;
      }
    }
    return to;
  };
  return pass(pass(image, true), false);
}

/** Mean of a disc-square image over each log-polar cell. */
function polar(image: Float32Array, size: number, az: number, rings: number, rMin: number) {
  const out = new Float32Array(az * rings);
  for (let row = 0; row < rings; row++) {
    for (let col = 0; col < az; col++) {
      let sum = 0;
      for (let j = 0; j < 4; j++) {
        const radius = rMin ** (1 - (row + (j + 0.5) / 4) / rings);
        for (let i = 0; i < 4; i++) {
          const angle = ((col + (i + 0.5) / 4) / az) * 2 * Math.PI;
          const x = Math.min(
            size - 1,
            Math.max(0, ((radius * Math.cos(angle) + 1) / 2) * size - 0.5),
          );
          const y = Math.min(
            size - 1,
            Math.max(0, ((radius * Math.sin(angle) + 1) / 2) * size - 0.5),
          );
          const u = Math.floor(x);
          const v = Math.floor(y);
          const s = x - u;
          const t = y - v;
          const at = (p: number, q: number) =>
            image[Math.min(size - 1, q) * size + Math.min(size - 1, p)]!;
          sum +=
            (at(u, v) * (1 - s) + at(u + 1, v) * s) * (1 - t) +
            (at(u, v + 1) * (1 - s) + at(u + 1, v + 1) * s) * t;
        }
      }
      out[row * az + col] = sum / 16;
    }
  }
  return out;
}

const lumOf = ([r, g, b]: LinearRgbPlanes) =>
  r.map((v, i) => 0.2126 * v + 0.7152 * g[i]! + 0.0722 * b[i]!);
const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

// ---- dust: how far the picture's threads dip under their surroundings ----
async function dustFromPicture() {
  const DUST_SIZE = 1500;
  const fine = lumOf(await reference(DUST_SIZE));
  const base = blur(closing(fine, DUST_SIZE, 7), DUST_SIZE, 5);
  const depth = fine.map((v, i) => {
    const x = (((i % DUST_SIZE) + 0.5) / DUST_SIZE) * 2 - 1;
    const y = ((Math.floor(i / DUST_SIZE) + 0.5) / DUST_SIZE) * 2 - 1;
    const tau = -Math.log((v + 0.004) / (base[i]! + 0.004));
    // The nucleus: its grain reads as threads.
    return Math.max(0, tau - job.dust.floor) * smooth((Math.hypot(x, y) - 0.03) / 0.03);
  });
  const curves = job.trace
    ? (JSON.parse(readFileSync(job.trace.path, 'utf8')).curves as GalaxyCurve[]).map((curve) => {
        const k = job.trace!.radiusPx / job.radiusPx;
        return {
          ...curve,
          nodes: curve.nodes.map((n) => ({ ...n, radius: n.radius * k, width: n.width * k })),
        };
      })
    : [];

  const measured = polar(depth, DUST_SIZE, DUST_AZ, DUST_RINGS, DUST_R_MIN);
  const coverage = Float32Array.from(measured, (_, i) =>
    DUST_R_MIN ** (1 - (Math.floor(i / DUST_AZ) + 0.5) / DUST_RINGS) > job.dust.readable ? 0 : 1,
  );
  const exemplar = {
    guide: { az: DUST_AZ, rings: DUST_RINGS, column: measured, coverage },
    structure: structureFromTrace(curves, DEFAULT_GALAXY_FIELD_TUNING),
  };
  // Unread cells are filled from this galaxy's own dust: nothing is borrowed from another.
  const library = buildDustLibrary([splitDustGuide(exemplar, DUST_R_MIN)], DUST_AZ, DUST_RINGS);
  const completed = completeDustGuide(exemplar, library, DUST_R_MIN, 1);
  // A flat ring profile is all the fill can carry out, so the unread rings also fall as the
  // picture's own light does, over the dust's longer scale.
  const ringLight = (radius: number) => {
    let sum = 0;
    for (let k = 0; k < DUST_AZ; k++) {
      const angle = (k / DUST_AZ) * 2 * Math.PI;
      const x = Math.floor(((radius * Math.cos(angle) + 1) / 2) * DUST_SIZE);
      const y = Math.floor(((radius * Math.sin(angle) + 1) / 2) * DUST_SIZE);
      sum += base[Math.min(DUST_SIZE - 1, y) * DUST_SIZE + Math.min(DUST_SIZE - 1, x)]!;
    }
    return sum / DUST_AZ;
  };
  const readableLight = ringLight(job.dust.readable);
  const { bytes, max } = encodeDustGuide({
    ...completed,
    column: completed.column.map((value, i) => {
      const radius = DUST_R_MIN ** (1 - (Math.floor(i / DUST_AZ) + 0.5) / DUST_RINGS);
      if (radius <= job.dust.readable) return value;
      return value * Math.min(1, ringLight(radius) / readableLight) ** (1 / DUST_SCALE_RATIO);
    }),
  });
  return {
    dustGen: { seed: 1, radiusKpc: job.radiusKpc, ...job.dustGen },
    dustGuide: {
      bytes: Array.from(bytes),
      file: { az: DUST_AZ, rings: DUST_RINGS, rMin: 0.02, rMax: 1, max },
      curves,
    },
    dustLibrary: null,
    hii: { enabled: false },
    // The guide is all the light; this also drops the described halo, an orange wash outside.
    disc: { enabled: false },
    dust: job.dustLook,
  };
}

/** A preset whose dust and look stay: only its light is fitted again. */
const kept = job.preset ? JSON.parse(readFileSync(job.preset, 'utf8')) : null;
const dustTuning = kept ? kept.f : await dustFromPicture();

// ---- light: the picture over what the dust lets through, else with its threads filled ----
const target = await reference(SIZE);
const through = job.transmission ? new Float32Array(readFileSync(job.transmission).buffer) : null;
const source = through
  ? target.map((c) => polar(c, SIZE, AZ, RINGS, R_MIN))
  : target.map((c) => polar(closing(c, SIZE, 4), SIZE, AZ, RINGS, R_MIN));
const cells = AZ * RINGS;
if (through) {
  // `transmit` states green then red; blue is extinguished more than green by about as much.
  const [green, red] = [through.subarray(0, cells), through.subarray(cells)];
  source.forEach((channel, c) =>
    channel.forEach((v, i) => {
      channel[i] = v / [red[i]!, green[i]!, green[i]! ** 2 / red[i]!][c]!;
    }),
  );
}
/** `job.ringGain` of a channel at a radius, linear between its knots. */
function gainAt(radius: number, channel: number): number {
  const knots = job.ringGain ?? [];
  if (knots.length === 0) return 1;
  const next = knots.findIndex(([at]) => at >= radius);
  if (next === 0) return knots[0]![channel + 1]!;
  if (next < 0) return knots[knots.length - 1]![channel + 1]!;
  const [from, to] = [knots[next - 1]!, knots[next]!];
  const t = (radius - from[0]) / (to[0] - from[0]);
  return from[channel + 1]! + (to[channel + 1]! - from[channel + 1]!) * t;
}
source.forEach((channel, c) =>
  channel.forEach((v, i) => {
    const radius = R_MIN ** (1 - (Math.floor(i / AZ) + 0.5) / RINGS);
    channel[i] = v * gainAt(radius, c);
  }),
);
const lum = (set: readonly Float32Array[], i: number) =>
  0.2126 * set[0]![i]! + 0.7152 * set[1]![i]! + 0.0722 * set[2]![i]!;
const base = Float32Array.from({ length: cells }, (_, i) => lum(source, i));
// The guide's colours walk one ramp from blue to orange, green never under it. The least green
// reachable at any warmth is reddest old light mixed with bluest young, so every cell is that
// mix and only the young share is fitted.
const OLD_GR = 1.05;
const YOUNG_GR = 0.15;
const blue = Float32Array.from({ length: cells }, (_, i) =>
  Math.min(
    0.85,
    Math.max(0, 0.55 - 0.6 * Math.log((source[0]![i]! + 1e-4) / (source[2]![i]! + 1e-4))),
  ),
);
const light = base;
/** The g-r of light that is `share` young and otherwise old, as `oldColourOf` undoes it. */
function mixedColour(share: number): number {
  const green = (colour: number) => {
    const q = 10 ** (-0.4 * colour);
    return (2 * q) / (1 + q);
  };
  const g = share * green(YOUNG_GR) + (1 - share) * green(OLD_GR);
  return -2.5 * Math.log10(g / (2 - g));
}
// Compact points standing over their neighbourhood: clusters and ionised knots.
const fineLum = lumOf(target);
const soft = blur(fineLum, SIZE, 3);
const spots = polar(
  fineLum.map((v, i) => {
    const radius = Math.hypot((i % SIZE) - SIZE / 2, Math.floor(i / SIZE) - SIZE / 2) / (SIZE / 2);
    return Math.max(0, v - 1.3 * soft[i]! - 0.01) * (1 - smooth((radius - 0.35) / 0.2));
  }),
  SIZE,
  AZ,
  RINGS,
  R_MIN,
);

const shared = { ...MILKY_WAY_GALAXY_PARAMS.shared } as Record<string, unknown>;
delete shared.armAges;
const p = {
  ...MILKY_WAY_GALAXY_PARAMS,
  shared: {
    ...shared,
    warpStrength: MEASURED_WARPS[job.warp].warpStrength,
    warpStart: MEASURED_WARPS[job.warp].warpStart,
    warpTwist: MEASURED_WARPS[job.warp].warpTwist,
    irregularity: 0,
    radius: presetRadius(job.radiusKpc),
  },
};
const render = kept?.r ?? { model: 'map', saturation: 1, gammaEncode: false, ...job.render };

const encode = (values: Float32Array) => {
  const top = Float32Array.from(values).sort()[Math.floor(0.999 * (values.length - 1))]! || 1;
  return {
    bytes: Array.from(values, (v) =>
      Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v / top)))),
    ),
    top,
  };
};

/** Mean over (2r+1)² polar cells. */
function boxMean(values: Float32Array, r: number): Float32Array {
  return values.map((_, cell) => {
    const row = Math.floor(cell / AZ);
    let sum = 0;
    let taken = 0;
    for (let y = Math.max(0, row - r); y <= Math.min(RINGS - 1, row + r); y++) {
      for (let x = (cell % AZ) - r; x <= (cell % AZ) + r; x++) {
        sum += values[y * AZ + ((x + AZ) % AZ)]!;
        taken++;
      }
    }
    return sum / taken;
  });
}

function preset() {
  // Young light is a share of the cell's light taken over its neighbourhood (17x17), so that the
  // old map keeps the picture's own grain, plus the picture's compact points: a wider mean taken
  // off cell by cell would leave the old map as the noise between the two.
  const whole = boxMean(light, 8);
  const bluePart = boxMean(
    light.map((v, i) => v * blue[i]!),
    8,
  );
  const young = Float32Array.from(light, (v, i) =>
    Math.min(
      v,
      (v * bluePart[i]!) / Math.max(whole[i]!, 1e-9) + Math.min(0.3 * v, job.spotGain * spots[i]!),
    ),
  );
  const old = light.map((v, i) => v - young[i]!);
  const y = encode(young);
  const o = encode(old);
  // `oldMax` and `youngMax` share a unit, so each map keeps its own scale.
  const lightGuide = {
    az: AZ,
    rings: RINGS,
    rMin: R_MIN,
    youngMax: y.top,
    young: y.bytes,
    oldMax: o.top,
    old: o.bytes,
    // The wanted total colour: where the young map holds less than its share, the renderer makes
    // the old light bluer instead.
    colour: Array.from(blue, (share) =>
      Math.round(255 * Math.min(1, Math.max(0, (mixedColour(share) + 0.2) / 1.6))),
    ),
  };
  return {
    type: 'galaxy-preset',
    version: 4,
    name: job.name,
    p: kept ? kept.p : p,
    r: render,
    f: { ...dustTuning, lightGuide: { ...kept?.f.lightGuide, ...lightGuide } },
    x: { enabled: false },
  };
}

const out = preset();
writeFileSync(job.out, JSON.stringify(out));
if (job.photoLight) writeLight(job.photoLight, out.f.lightGuide as GalaxyLightGuide);
console.log('wrote', job.out);

/** The new maps into the measurement the assembler reads; the disc's light and edge stay. */
function writeLight(path: string, guide: GalaxyLightGuide): void {
  const file = JSON.parse(readFileSync(path, 'utf8')) as GalaxyMeasurements;
  const values = guideLightValues(guide);
  const replaced = Object.entries(values).map(([name, value]) => [
    name,
    { ...file[name as keyof typeof values]!, value },
  ]);
  writeFileSync(path, JSON.stringify({ ...file, ...Object.fromEntries(replaced) }));
}
