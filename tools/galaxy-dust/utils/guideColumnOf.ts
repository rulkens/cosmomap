import { decodeDustGuide } from './decodeDustGuide';
import type { GalaxyDustMeasured } from '../@types/GalaxyDustMeasured';
import type { GalaxyLightGrid } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGrid';

/** A measured dust column read at every cell of a light guide's grid. */
export function guideColumnOf(dust: GalaxyDustMeasured, grid: GalaxyLightGrid): Float32Array {
  const { bytes, file } = dust;
  const { column } = decodeDustGuide(Uint8Array.from(bytes), file);
  const { az, rings, rMin, rMax } = file;
  return Float32Array.from({ length: grid.columns * grid.rows }, (_, cell) => {
    const [x, z] = grid.pointIn(cell, 0.5, 0.5);
    const ring = (Math.log(Math.hypot(x, z) / rMin) / Math.log(rMax / rMin)) * rings;
    const turn = (Math.atan2(z, x) / (2 * Math.PI) + 1) * az;
    if (ring >= rings) return 0;
    return column[Math.max(0, Math.floor(ring)) * az + (Math.floor(turn) % az)]!;
  });
}
