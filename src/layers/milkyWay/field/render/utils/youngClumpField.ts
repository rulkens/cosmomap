import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';
import {
  YOUNG_CLUMP_DEPTH,
  YOUNG_CLUMP_SIDE,
  YOUNG_CLUMP_TEXEL_PC,
} from '../../data/youngClump.constants';
import type { YoungClumpField } from '../../@types/YoungClumpField';
import { wrappingNoise } from './wrappingNoise';

// Where groups are born: a multiplicative cascade, a lognormal factor per octave
// of cells. [cell in texels, variance of its log].
const OCTAVES: readonly (readonly [cell: number, variance: number])[] = [
  [16, 0.2],
  [8, 0.25],
  [4, 0.25],
];
// Young clusters and associations: dN/dM ~ M^-2 up to the cut-off of spirals,
// 2.1e5 solar masses (Gieles 2009, MNRAS 394, 2113).
const MASS_LOW = 100;
const MASS_CUT = 2.1e5;
// Grouped mass of a tile: 0.01 solar masses a year and kpc^2 for 40 Myr, an arm's.
const TILE_MASS = 2.4e5;
// The weak size-mass relation, R ~ M^0.24 (Brown & Gnedin 2021, MNRAS 508, 5935),
// for unbound associations, which hold most young stars: 20 pc at 1000 solar
// masses, set with the knots to near the measured 1 + xi = (r / 100 pc)^-0.69
// (Gouliermis et al. 2015, MNRAS 452, 3508).
const RADIUS_PC = 20;
const RADIUS_SLOPE = 0.24;
// A group is this many knots strewn about its radius, so that none is a disc.
const KNOTS = 40;
// The share born bound, in a cluster at the group's heart too small to resolve
// (Kruijssen 2012, MNRAS 426, 3008: 0.1 to 0.3 in spirals).
const BOUND = 0.2;
// A group fades as age^-0.6 in g light from 3 Myr to 40 Myr, the span of the
// grouped light: BC03's light of a steady birth rate grows as age^0.4 there.
const FADE = 0.6;
const [YOUNGEST, OLDEST] = [3, 40];
// Scale height of the young stars, pc.
const LAYER_PC = 45;

const SIDE = YOUNG_CLUMP_SIDE;
const DEPTH = YOUNG_CLUMP_DEPTH;

// The chance of a birth, texel by texel, summed up to each.
function birthSums(random: () => number): Float64Array {
  const log = new Float32Array(SIDE * SIDE * DEPTH);
  for (const [cell, variance] of OCTAVES) {
    const noise = wrappingNoise(SIDE, DEPTH, cell, random);
    for (let i = 0; i < log.length; i++) log[i]! += Math.sqrt(variance) * noise[i]!;
  }
  const sums = new Float64Array(log.length);
  let total = 0;
  log.forEach((v, i) => (sums[i] = total += Math.exp(v)));
  return sums;
}

// The knot's Gaussian along one axis into 'weights', and its sum.
function axis(at: number, sigma: number, reach: number, weights: Float64Array): number {
  const first = Math.floor(at) - reach;
  let total = 0;
  for (let i = 0; i <= 2 * reach; i++) {
    const away = first + i + 0.5 - at;
    total += weights[i] = Math.exp(-(away * away) / (2 * sigma * sigma));
  }
  return total;
}

// A Gaussian knot of 'mass' about a point, texels, wrapping on all three axes.
function addKnot(
  out: Float32Array,
  [x, y, z]: readonly [number, number, number],
  sigma: number,
  mass: number,
  [wx, wy, wz]: readonly [Float64Array, Float64Array, Float64Array],
): void {
  const reach = Math.ceil(2.5 * sigma);
  const share =
    mass / (axis(x, sigma, reach, wx) * axis(y, sigma, reach, wy) * axis(z, sigma, reach, wz));
  const [x0, y0, z0] = [Math.floor(x) - reach, Math.floor(y) - reach, Math.floor(z) - reach];
  for (let k = 0; k <= 2 * reach; k++) {
    for (let j = 0; j <= 2 * reach; j++) {
      const row = (((z0 + k) & (DEPTH - 1)) * SIDE + ((y0 + j) & (SIDE - 1))) * SIDE;
      const across = share * wz[k]! * wy[j]!;
      for (let i = 0; i <= 2 * reach; i++) out[row + ((x0 + i) & (SIDE - 1))]! += across * wx[i]!;
    }
  }
}
/**
 * The young light's clumping field, the same for every galaxy: the light of
 * associations strewn through the thin layer. The textures are baked from it
 * on the GPU (`bakeYoungClump`), its columns weighed by the layer's exponential.
 */
export function youngClumpField(): YoungClumpField {
  const random = mulberry32(2);
  const sums = birthSums(random);
  const born = (): number => {
    const draw = random() * sums[sums.length - 1]!;
    let [low, high] = [0, sums.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sums[middle]! < draw) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const spread = 1 / MASS_LOW - 1 / MASS_CUT;
  const count = Math.round((TILE_MASS * spread) / Math.log(MASS_CUT / MASS_LOW));
  const out = new Float32Array(SIDE * SIDE * DEPTH);
  // The widest knot reaches this far either side.
  const widest = Math.ceil(
    (2.5 * RADIUS_PC * (MASS_CUT / 1000) ** RADIUS_SLOPE) / YOUNG_CLUMP_TEXEL_PC / 6,
  );
  const axes = [0, 1, 2].map(() => new Float64Array(2 * Math.max(widest, 2) + 1)) as [
    Float64Array,
    Float64Array,
    Float64Array,
  ];
  for (let group = 0; group < count; group++) {
    // Evenly through the mass function, so that the tile holds a fair draw of it.
    const mass = 1 / (1 / MASS_LOW - ((group + 0.5) / count) * spread);
    const radius = (RADIUS_PC * (mass / 1000) ** RADIUS_SLOPE) / YOUNG_CLUMP_TEXEL_PC;
    const light = mass * Math.max(random() * OLDEST, YOUNGEST) ** -FADE;
    const index = born();
    const home: [number, number, number] = [
      (index % SIDE) + random(),
      (Math.floor(index / SIDE) % SIDE) + random(),
      // In the thin of the layer, where the columns weigh them in full.
      DEPTH / 2 + ((random() - 0.5) * LAYER_PC) / YOUNG_CLUMP_TEXEL_PC,
    ];
    addKnot(out, home, 0.6, BOUND * light, axes);
    const strew = radius / Math.sqrt(3);
    for (let knot = 0; knot < KNOTS; knot++) {
      const at: [number, number, number] = [
        home[0] + strew * gauss(),
        home[1] + strew * gauss(),
        home[2] + strew * gauss(),
      ];
      addKnot(out, at, Math.max(radius / 6, 0.6), ((1 - BOUND) * light) / KNOTS, axes);
    }
  }
  const planes = new Float64Array(DEPTH);
  for (let i = 0; i < out.length; i++) planes[Math.floor(i / (SIDE * SIDE))]! += out[i]!;
  const mean = planes.reduce((total, v) => total + v, 0) / out.length;
  for (let i = 0; i < out.length; i++) out[i]! /= mean;
  const layer = Array.from({ length: DEPTH }, (_, h) =>
    Math.exp((-Math.abs(h - (DEPTH - 1) / 2) * YOUNG_CLUMP_TEXEL_PC) / LAYER_PC),
  );
  // A shifted plane keeps its sum, so this is the mean of every column.
  const columns = layer.reduce((total, w, h) => total + (w * planes[h]!) / (SIDE * SIDE) / mean, 0);
  return { field: out, weights: Float32Array.from(layer, (w) => w / columns) };
}
