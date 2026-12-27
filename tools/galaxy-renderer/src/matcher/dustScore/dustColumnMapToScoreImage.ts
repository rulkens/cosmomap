import type { DustScoreImage } from '../../../@types/matcher/DustScoreImage';
import type { GalaxyDustColumnMap } from '../../../../@types/galaxyStructure/GalaxyDustColumnMap';
import { DUST_WORK_RADIUS } from './dustScore.constants';

/**
 * Cartesian view of the log-polar map, `radius` 1 = the work radius. Cell centres sit at
 * azimuth (i + .5) / az turns (atan2(row, column)) and at ring fraction (j + .5) / rings
 * of ln(rMax / rMin), as `ismMapCartesianBake.wesl` reads them. Inside rMin clamps.
 */
export function dustColumnMapToScoreImage(map: GalaxyDustColumnMap): DustScoreImage {
  const { az, rings, rMin, rMax, column, coverage } = map;
  // Room for the whole disc: a smaller square cuts radius 1 off along the axes.
  const size = 2 * DUST_WORK_RADIUS + 2;
  const centre = (size - 1) / 2;
  const output = new Float32Array(size * size);
  const validity = coverage && new Uint8Array(size * size);
  const span = Math.log(rMax / rMin);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = col - centre;
      const y = row - centre;
      const radius = Math.hypot(x, y) / DUST_WORK_RADIUS;
      if (radius > rMax) continue;
      const turn = Math.atan2(y, x) / (2 * Math.PI);
      const a = (turn < 0 ? turn + 1 : turn) * az - 0.5 + az;
      const ring = (Math.log(Math.max(radius, rMin) / rMin) / span) * rings - 0.5;
      const j = Math.min(rings - 1, Math.max(0, ring));
      const j0 = Math.floor(j);
      const j1 = Math.min(rings - 1, j0 + 1);
      const i0 = Math.floor(a) % az;
      const i1 = (i0 + 1) % az;
      const fa = a - Math.floor(a);
      const fj = j - j0;
      if (validity)
        validity[row * size + col] = coverage[Math.round(j) * az + (Math.round(a) % az)]!;
      output[row * size + col] =
        (column[j0 * az + i0]! * (1 - fa) + column[j0 * az + i1]! * fa) * (1 - fj) +
        (column[j1 * az + i0]! * (1 - fa) + column[j1 * az + i1]! * fa) * fj;
    }
  }
  return {
    width: size,
    height: size,
    column: output,
    validity,
    centerX: centre,
    centerY: centre,
    radius: DUST_WORK_RADIUS,
  };
}
