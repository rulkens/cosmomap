import type { GalaxyLightGrid } from '../@types/GalaxyLightGrid';
import { measureRingWinding } from '../../guideFill/measureRingWinding';
import {
  DISC_END_FALL,
  DISC_END_SCALE,
  LIGHT_MAP_HANDOVER_WIDTH,
  LIGHT_MAP_MEASURED_TO,
  LIGHT_MAP_REACH,
  LIGHT_MAP_SIZE,
} from '../data/lightMap.constants';
import { discEndOf } from './discEndOf';
import { discEndWeight } from './discEndWeight';
import { packRgb9e5 } from './packRgb9e5';

/** The fall is fitted to the rings from here to where the handover begins. */
const FIT_FROM = 0.45;
/** Bounds on the fall's e-folding: a flat or rising outer profile still has to end. */
const SCALE_RANGE = [0.06, DISC_END_SCALE] as const;
/**
 * How far a sector reaches: its fall is stretched by 1 + this times its brightness's excess over
 * the mean, within the bounds. The angle is the half-width the brightness is averaged over.
 */
const REACH_GAIN = 0.8;
const REACH_RANGE = [0.75, 1.4] as const;
const REACH_BLUR = 0.5;
/** Azimuth samples of a ring. */
const AROUND = 180;

/**
 * Taps of a halving, on the four texels round the new one. A 2 x 2 box leaves a coarse level square
 * in the map's axes, and dividing by it (dustSharpen) framed every bright knot.
 */
const BINOMIAL = [0.125, 0.375, 0.375, 0.125] as const;
/**
 * The deviation of the read the third layer stands for, in widths read: level j is blurred for a
 * read 4^j texels wide and stored 2^j times finer than that, so no bilinear square of it shows.
 */
const READ_SIGMA = 0.8;

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * The two fields (linear rgb per cell of `grid`) resampled onto the square map, x and z over
 * -`LIGHT_MAP_REACH`..`LIGHT_MAP_REACH` guide radii, and filtered down the mip chain, with a
 * third layer: the first under round blurs, which the march's broad reads take. The
 * outer rings blend into their mean, or into the sector's own light where that is dimmer, falling
 * off exponentially, which runs on past the guide.
 */
export function buildLightMapMips(
  fields: readonly [Float32Array, Float32Array],
  grid: GalaxyLightGrid,
  measuredTo?: number,
  size = LIGHT_MAP_SIZE,
): Uint32Array[] {
  const { columns, rows, wraps } = grid;
  /** The six channels of both fields at a point of the grid, added into `out` at `weight`. */
  const add = (px: number, pz: number, weight: number, out: number[]) => {
    const [across, down] = grid.at(px, pz);
    // Past a grid's edge its edge cells hold.
    const at = Math.min(rows - 1, Math.max(0, down));
    const row = Math.min(rows - 2, Math.floor(at));
    const t = at - row;
    const turn = wraps ? across : Math.min(columns - 1, Math.max(0, across));
    const column = Math.floor(turn);
    const s = turn - column;
    const left = column % columns;
    const right = wraps ? (column + 1) % columns : Math.min(columns - 1, column + 1);
    fields.forEach((field, layer) => {
      for (let c = 0; c < 3; c++) {
        const near = field[(row * columns + left) * 3 + c]! * (1 - s);
        const nearRight = field[(row * columns + right) * 3 + c]! * s;
        const far = field[((row + 1) * columns + left) * 3 + c]! * (1 - s);
        const farRight = field[((row + 1) * columns + right) * 3 + c]! * s;
        out[layer * 3 + c]! += weight * ((near + nearRight) * (1 - t) + (far + farRight) * t);
      }
    });
  };

  /** The mean of each channel round the ring at `radius`. */
  const ringMean = (radius: number) => {
    const out = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < AROUND; k++) {
      const angle = (k / AROUND) * 2 * Math.PI;
      add(radius * Math.cos(angle), radius * Math.sin(angle), 1 / AROUND, out);
    }
    return out;
  };
  const to = measuredTo ?? LIGHT_MAP_MEASURED_TO;
  const end = discEndOf(measuredTo);
  const from = measuredTo === undefined ? to - LIGHT_MAP_HANDOVER_WIDTH : end.from;
  const scale = tailScale(ringMean, from);
  // The fitted model's level at the hand-over, per channel, from the rings inside it.
  const level = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const radius = from - 0.05 * i;
    ringMean(radius).forEach((value, c) => {
      level[c]! += (value * Math.exp((radius - from) / scale)) / 4;
    });
  }
  const lightAt = (radius: number) =>
    Float64Array.from({ length: AROUND }, (_, k) => {
      const angle = (k / AROUND) * 2 * Math.PI;
      const out = [0, 0, 0, 0, 0, 0];
      add(radius * Math.cos(angle), radius * Math.sin(angle), 1, out);
      return out.reduce((sum, value) => sum + value, 0);
    });
  const winding = windingOf(lightAt);
  const excess = reachExcess(lightAt);
  const held = heldLevel(
    lightAt(from),
    level.reduce((sum, value) => sum + value, 0),
  );

  /**
   * How far the sector at a point past the hand-over has fallen, against the fitted fall: brighter
   * sectors, wound out as the arms are, reach further. Only the reach varies: structure carried out
   * round the winding drew thin arcs on the sky.
   */
  const fallAt = (radius: number, angle: number) => {
    const past = radius - from;
    const turned = angle - winding * Math.log(radius / from);
    const turn = (((turned / (2 * Math.PI)) % 1) + 1) * AROUND;
    const reach = Math.min(
      REACH_RANGE[1],
      Math.max(REACH_RANGE[0], 1 + REACH_GAIN * excess[Math.floor(turn) % AROUND]!),
    );
    return Math.exp(
      (past / scale) * (1 - 1 / reach) +
        (Math.max(0, radius - to) / DISC_END_FALL) ** 2 * (1 - 1 / reach ** 2),
    );
  };
  // Each ring of the continuation is held to the fitted level: only its spread round the ring varies.
  const steps = 48;
  const span = LIGHT_MAP_REACH - from;
  const norms = Array.from({ length: steps + 1 }, (_, i) => {
    let sum = 0;
    for (let k = 0; k < AROUND; k++) {
      sum += fallAt(from + (span * i) / steps, (k / AROUND) * 2 * Math.PI) / AROUND;
    }
    return sum;
  });

  let layers = fields.map(() => new Float32Array(size * size * 3));
  for (let y = 0; y < size; y++) {
    const z = (((y + 0.5) / size) * 2 - 1) * LIGHT_MAP_REACH;
    for (let x = 0; x < size; x++) {
      const px = (((x + 0.5) / size) * 2 - 1) * LIGHT_MAP_REACH;
      const radius = Math.hypot(px, z);
      if (radius >= LIGHT_MAP_REACH) continue;
      const out = [0, 0, 0, 0, 0, 0];
      // A square guide that states no `measuredTo` is an irregular's, whose light ends where its
      // galaxy does; a drawn galaxy's states one.
      const carried = grid.wraps || measuredTo !== undefined;
      const tail = carried ? smooth(from, to, radius) : 0;
      if (tail < 1) add(px, z, 1 - tail, out);
      if (tail > 0) {
        // The fitted fall from the hand-over, closed off past the measured radius.
        const fall =
          Math.exp(-(radius - from) / scale) * discEndWeight(radius, { from: to, scale: Infinity });
        const angle = Math.atan2(z, px);
        const stretch = fallAt(Math.max(radius, from), angle);
        const dim = held[Math.floor((angle / (2 * Math.PI) + 1) * AROUND) % AROUND]!;
        const at = (Math.max(0, radius - from) / span) * steps;
        const row = Math.min(steps - 1, Math.floor(at));
        const norm = norms[row]! * (row + 1 - at) + norms[row + 1]! * (at - row);
        for (let c = 0; c < 6; c++) out[c]! += (tail * fall * dim * level[c]! * stretch) / norm;
      }
      const texel = (y * size + x) * 3;
      for (let c = 0; c < 6; c++) layers[c < 3 ? 0 : 1]![texel + (c % 3)] = out[c]!;
    }
  }

  const mips: Uint32Array[] = [];
  // Down to a side of four.
  for (let level = 0, side = size; side >= 4; level++, side /= 2) {
    const packed = new Uint32Array(side * side * 3);
    const old = layers[0]!;
    const broad = level === 0 ? old : blur(old, side, READ_SIGMA * Math.sqrt(4 ** level - 1));
    [...layers, broad].forEach((rgb, layer) => {
      for (let i = 0; i < side * side; i++) {
        packed[layer * side * side + i] = packRgb9e5(rgb[i * 3]!, rgb[i * 3 + 1]!, rgb[i * 3 + 2]!);
      }
    });
    mips.push(packed);
    // Level 1 stays a box: the sharp reads live on levels 0 and 1.
    layers = layers.map((rgb) => halve(rgb, side, level === 0 ? [0, 0.5, 0.5, 0] : BINOMIAL));
  }
  return mips;
}

/** A square rgb map under a Gaussian of `sigma` texels, mirrored at its edges to keep its mean. */
function blur(rgb: Float32Array, side: number, sigma: number): Float32Array<ArrayBuffer> {
  const reach = Math.ceil(3 * sigma);
  const bell = Float64Array.from({ length: 2 * reach + 1 }, (_, i) =>
    Math.exp(-0.5 * ((i - reach) / sigma) ** 2),
  );
  const sum = bell.reduce((total, weight) => total + weight, 0);
  const weights = bell.map((weight) => weight / sum);
  // The texel each tap reads, from `reach` before a line's start to `reach` past its end.
  const source = Int32Array.from({ length: side + 2 * reach }, (_, i) => {
    const m = (((i - reach) % (2 * side)) + 2 * side) % (2 * side);
    return m < side ? m : 2 * side - 1 - m;
  });
  const pass = (from: Float32Array, step: number, stride: number) => {
    const out = new Float32Array(from.length);
    for (let line = 0; line < side; line++) {
      for (let i = 0; i < side; i++) {
        let [r, g, b] = [0, 0, 0];
        for (let k = 0; k < weights.length; k++) {
          const at = (line * stride + source[i + k]! * step) * 3;
          const weight = weights[k]!;
          r += weight * from[at]!;
          g += weight * from[at + 1]!;
          b += weight * from[at + 2]!;
        }
        const to = (line * stride + i * step) * 3;
        out[to] = r;
        out[to + 1] = g;
        out[to + 2] = b;
      }
    }
    return out;
  };
  return pass(pass(rgb, 1, side), side, 1);
}

/** A square rgb map at half the side, filtered along x then z; an edge texel holds past the edge. */
function halve(
  rgb: Float32Array,
  side: number,
  taps: readonly number[],
): Float32Array<ArrayBuffer> {
  const half = side / 2;
  const clamp = (i: number) => Math.min(side - 1, Math.max(0, i));
  const rows = new Float32Array(side * half * 3);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < half; x++) {
      for (let k = 0; k < 4; k++) {
        const from = (y * side + clamp(2 * x - 1 + k)) * 3;
        for (let c = 0; c < 3; c++) rows[(y * half + x) * 3 + c]! += taps[k]! * rgb[from + c]!;
      }
    }
  }
  const out = new Float32Array(half * half * 3);
  for (let y = 0; y < half; y++) {
    for (let k = 0; k < 4; k++) {
      const row = clamp(2 * y - 1 + k) * half;
      for (let x = 0; x < half; x++) {
        const from = (row + x) * 3;
        for (let c = 0; c < 3; c++) out[(y * half + x) * 3 + c]! += taps[k]! * rows[from + c]!;
      }
    }
  }
  return out;
}

/** The e-folding, in guide radii, of the outer rings' mean light: a line through its logarithm. */
function tailScale(ringMean: (radius: number) => readonly number[], to: number): number {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = FIT_FROM + ((to - FIT_FROM) * i) / 9;
    const light = ringMean(radius).reduce((sum, value) => sum + value, 0);
    return [radius, Math.log(light + 1e-12)] as const;
  });
  const meanX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const meanY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  const slope =
    points.reduce((sum, [x, y]) => sum + (x - meanX) * (y - meanY), 0) /
    points.reduce((sum, [x]) => sum + (x - meanX) ** 2, 0);
  const scale = slope < 0 ? -1 / slope : SCALE_RANGE[1];
  return Math.min(SCALE_RANGE[1], Math.max(SCALE_RANGE[0], scale));
}

/** How the outer disc's structure turns with radius, over its rings from 0.45 to 0.85. */
function windingOf(lightAt: (radius: number) => Float64Array): number {
  const [rMin, rings] = [0.45, 16];
  const values = new Float64Array(rings * AROUND);
  for (let ring = 0; ring < rings; ring++) {
    values.set(lightAt(rMin ** (1 - (ring + 0.5) / rings)), ring * AROUND);
  }
  const known = new Uint8Array(rings * AROUND).fill(1);
  return measureRingWinding(values, known, AROUND, rings, rMin, 0, 13).winding;
}

/**
 * The share of the fitted level each azimuth's continuation may take: never more than its own disc
 * holds where the continuation takes over, or the light rises again past a dim sector. Its lowest
 * within `REACH_BLUR`, then averaged over the same, so no share exceeds the azimuth's own light and
 * no knot is carried out as a streak.
 */
function heldLevel(own: Float64Array, level: number): Float64Array {
  const half = Math.round((REACH_BLUR / (2 * Math.PI)) * AROUND);
  const near = (values: Float64Array, k: number) =>
    Array.from({ length: 2 * half + 1 }, (_, n) => values[(k + n - half + AROUND) % AROUND]!);
  const lowest = own.map((_, k) => Math.min(...near(own, k)));
  return lowest.map((_, k) => {
    const mean = near(lowest, k).reduce((sum, value) => sum + value, 0) / (2 * half + 1);
    return level > 0 ? Math.min(1, mean / level) : 0;
  });
}

/** Each azimuth's brightness in the outer disc over the mean, less 1, broadly averaged. */
function reachExcess(lightAt: (radius: number) => Float64Array): Float64Array {
  const sum = new Float64Array(AROUND);
  for (const radius of [0.6, 0.7, 0.8, 0.85]) {
    lightAt(radius).forEach((value, k) => {
      sum[k]! += value;
    });
  }
  const mean = sum.reduce((total, value) => total + value, 0) / AROUND;
  const half = Math.round((REACH_BLUR / (2 * Math.PI)) * AROUND);
  return sum.map((_, k) => {
    let near = 0;
    for (let n = -half; n <= half; n++) near += sum[(k + n + AROUND) % AROUND]!;
    return mean > 0 ? near / (2 * half + 1) / mean - 1 : 0;
  });
}
