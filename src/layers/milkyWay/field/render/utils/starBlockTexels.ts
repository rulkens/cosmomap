import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';
import {
  STAR_BLOCK_DEPTH,
  STAR_BLOCK_RANGE,
  STAR_BLOCK_SIDE,
  STAR_BLOCK_SLOPES,
  STAR_BLOCK_STEP,
} from '../../data/starBlock.constants';
import { addShiftedDown } from './addShiftedDown';
import { shiftedAlong } from './shiftedAlong';

// Stars a texel column and the brightest over the faintest, dN/dL ~ L^-2: old, young.
const POPULATIONS: readonly (readonly [stars: number, brightest: number])[] = [
  [12, 30],
  [2, 300],
];

const SIDE = STAR_BLOCK_SIDE;
const wrap = (i: number) => i & (SIDE - 1);

// The light of each height's stars, a plane each, a star shared between the four
// texels round it.
function starPlanes(stars: number, brightest: number, random: () => number): Float32Array[] {
  const planes = Array.from({ length: STAR_BLOCK_DEPTH }, () => new Float32Array(SIDE * SIDE));
  for (let i = stars * SIDE * SIDE; i > 0; i--) {
    const plane = planes[Math.floor(random() * STAR_BLOCK_DEPTH)]!;
    const x = random() * SIDE;
    const y = random() * SIDE;
    const light = 1 / (1 - random() * (1 - 1 / brightest));
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - x0, y - y0];
    plane[y0 * SIDE + x0]! += light * (1 - fx) * (1 - fy);
    plane[y0 * SIDE + wrap(x0 + 1)]! += light * fx * (1 - fy);
    plane[wrap(y0 + 1) * SIDE + x0]! += light * (1 - fx) * fy;
    plane[wrap(y0 + 1) * SIDE + wrap(x0 + 1)]! += light * fx * fy;
  }
  return planes;
}

/**
 * The unresolved stars' block as the composite reads it: rg8snorm texels, x and
 * y the ray's crossing of the block's mid-plane, z = row * slopes + column of its
 * slope. Red is the old stars' fluctuation, green the young ones' (fewer a column,
 * so a heavier tail), each of zero mean and unit rms over `STAR_BLOCK_RANGE`.
 * Every slope's column sums all the block's stars, sheared to that slope.
 */
export function starBlockTexels(): Int8Array {
  const random = mulberry32(1);
  const slopes = STAR_BLOCK_SLOPES;
  const slopeOf = (i: number) => (i - (slopes - 1) / 2) * STAR_BLOCK_STEP;
  const heightOf = (i: number) => i - (STAR_BLOCK_DEPTH - 1) / 2;
  const out = new Int8Array(SIDE * SIDE * slopes * slopes * 2);
  POPULATIONS.forEach(([stars, brightest], channel) => {
    const planes = starPlanes(stars, brightest, random);
    // A star at height h shows where the ray at slope m crosses 0: x - m h.
    const alongX = Array.from({ length: slopes }, (_, i) =>
      planes.map((plane, h) => shiftedAlong(plane, slopeOf(i) * heightOf(h), SIDE)),
    );
    let rms = 0;
    let mean = 0;
    for (let row = 0; row < slopes; row++) {
      for (let column = 0; column < slopes; column++) {
        const sum = new Float32Array(SIDE * SIDE);
        alongX[column]!.forEach((plane, h) =>
          addShiftedDown(sum, plane, slopeOf(row) * heightOf(h), SIDE),
        );
        if (rms === 0) {
          // One scale for every slope, so that the noise holds its strength across them.
          mean = sum.reduce((total, v) => total + v, 0) / sum.length;
          rms = Math.sqrt(sum.reduce((total, v) => total + (v - mean) ** 2, 0) / sum.length);
        }
        const layer = (row * slopes + column) * SIDE * SIDE;
        for (let i = 0; i < sum.length; i++) {
          const value = (sum[i]! - mean) / rms / STAR_BLOCK_RANGE;
          out[(layer + i) * 2 + channel] = Math.round(127 * Math.min(1, Math.max(-1, value)));
        }
      }
    }
  });
  return out;
}
