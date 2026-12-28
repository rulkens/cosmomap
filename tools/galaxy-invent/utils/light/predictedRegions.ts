import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyLightGrid } from '../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGrid';
import type { GalaxyLineLight } from '../../@types/GalaxyLineLight';
import {
  COMPLEX_SIGMA_PC,
  HII_KNOTS,
  HII_LF_SLOPE,
  HII_LOG_L,
  HII_SIZE_LAW,
  NEW_COMPLEX_CHANCE,
  PREDICTED_KNOT_SHARE,
} from '../../../../src/layers/milkyWay/field/lightGuide/data/lineLight.constants';
import { cumulativeIndexOf } from './cumulativeIndexOf';

/** How far above its ring a cell is, in the ring's own scatter, at most `top`. */
function standingIn(values: Float32Array, columns: number, top: number): Float32Array {
  const out = new Float32Array(values.length);
  for (let start = 0; start < values.length; start += columns) {
    const ring = values.subarray(start, start + columns);
    const mean = ring.reduce((sum, value) => sum + value, 0) / columns;
    const spread = Math.sqrt(ring.reduce((sum, value) => sum + (value - mean) ** 2, 0) / columns);
    ring.forEach((value, i) => {
      out[start + i] = spread > 0 ? Math.min(top, (value - mean) / spread) : 0;
    });
  }
  return out;
}

/**
 * HII regions for a galaxy with no measured ones: in complexes on the arms and dust lanes, with a
 * steep luminosity function. Arms and lanes count by how they stand out in their own ring, so a
 * smooth map places as sharply as a clumpy one; `gas` sets how many a ring gets. A region on
 * less than the disc's mean young light is dimmed: the measured galaxies' bright ones never are.
 */
export function predictedRegions(
  grid: GalaxyLightGrid,
  young: Float32Array,
  column: Float32Array | null,
  gas: Float32Array,
  seed: number,
  outerRadiusPc: number,
): GalaxyLineLight['regions'] {
  const { columns, rows } = grid;
  const arm = standingIn(young, columns, 2.5);
  const lane = column && standingIn(column, columns, 2);
  const cumulative = new Float64Array(columns * rows);
  let weight = 0;
  for (let row = 0; row < rows; row++) {
    let ringGas = 0;
    let ringWeight = 0;
    const within = new Float64Array(columns);
    for (let i = 0; i < columns; i++) {
      const cell = row * columns + i;
      const [x, z] = grid.pointIn(cell, 0.5, 0.5);
      if (Math.hypot(x, z) >= 0.95) continue;
      ringGas += gas[cell]!;
      within[i] = Math.exp(0.8 * arm[cell]! + (lane ? 0.4 * lane[cell]! : 0));
      ringWeight += within[i]!;
    }
    for (let i = 0; i < columns; i++) {
      if (ringWeight > 0) weight += (grid.cellArea(row) * ringGas * within[i]!) / ringWeight;
      cumulative[row * columns + i] = weight;
    }
  }
  if (weight <= 0) return [];

  let youngLight = 0;
  let discArea = 0;
  young.forEach((value, cell) => {
    if (Math.hypot(...grid.pointIn(cell, 0.5, 0.5)) >= 1) return;
    const area = grid.cellArea(Math.floor(cell / columns));
    youngLight += area * value;
    discArea += area;
  });
  const meanYoung = youngLight / discArea;
  const youngAt = (x: number, z: number) => {
    const [column, row] = grid.at(x, z);
    const inRow = Math.min(rows - 1, Math.max(0, Math.round(row)));
    return young[inRow * columns + ((Math.round(column) + columns) % columns)] ?? 0;
  };

  const random = mulberry32(seed ^ 0x48494920); // "HII "
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const power = 1 - HII_LF_SLOPE;
  const [from, to] = HII_LOG_L.map((log) => 10 ** (power * log));
  const [alongPc, acrossPc] = COMPLEX_SIGMA_PC;
  /** Each region's complex centre: joining a region's complex favours the large ones. */
  const centres: (readonly [number, number])[] = [];
  const drawn = Array.from({ length: HII_KNOTS }, () => {
    let centre = centres[Math.floor(random() * centres.length)];
    if (!centre || random() < NEW_COMPLEX_CHANCE) {
      const cell = cumulativeIndexOf(cumulative, random() * weight);
      centre = grid.pointIn(cell, random(), random());
    }
    centres.push(centre);
    const [cx, cz] = centre;
    const radius = Math.max(Math.hypot(cx, cz), 1e-9);
    const along = (alongPc / outerRadiusPc) * normal();
    const across = (acrossPc / outerRadiusPc) * normal();
    const x = cx + (-cz * along + cx * across) / radius;
    const z = cz + (cx * along + cz * across) / radius;
    const lit = Math.min(1, youngAt(x, z) / meanYoung);
    const drawnL = Math.log10(from! + random() * (to! - from!)) / power;
    const logL = drawnL + 2 * Math.log10(Math.max(lit, 0.01));
    const radiusPc =
      10 ** (HII_SIZE_LAW[0] + HII_SIZE_LAW[1] * (logL - 38)) * Math.exp(0.4 * normal());
    return { x, z, share: 10 ** (logL - 38), radiusPc };
  });
  const sum = drawn.reduce((all, region) => all + region.share, 0);
  return drawn.map((region) => ({
    ...region,
    share: (PREDICTED_KNOT_SHARE * region.share) / sum,
  }));
}
