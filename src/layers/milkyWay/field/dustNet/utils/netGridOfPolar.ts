import { ISM_MAP_AZ } from '../../ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../ismMap/data/ismMapRings';

/**
 * A polar map on the smallest grid that loses none of its cells and doubles to the ISM map in
 * both axes, which the refiner's column must: the write pass reads it as ISM_MAP_RINGS long.
 */
export function netGridOfPolar(
  map: Float32Array,
  az: number,
  rings: number,
): { readonly az: number; readonly rings: number; readonly map: Float32Array<ArrayBuffer> } {
  const aspect = ISM_MAP_AZ / ISM_MAP_RINGS;
  let columns = ISM_MAP_AZ;
  while (columns / 2 >= Math.max(az, rings * aspect)) columns /= 2;
  const rows = columns / aspect;
  const out = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    const y = Math.min(rings - 1, Math.max(0, ((row + 0.5) * rings) / rows - 0.5));
    const top = Math.floor(y);
    const low = Math.min(top + 1, rings - 1);
    const v = y - top;
    for (let column = 0; column < columns; column++) {
      const x = ((column + 0.5) * az) / columns - 0.5 + az;
      const left = Math.floor(x) % az;
      const right = (left + 1) % az;
      const u = x % 1;
      out[row * columns + column] =
        (map[top * az + left]! * (1 - u) + map[top * az + right]! * u) * (1 - v) +
        (map[low * az + left]! * (1 - u) + map[low * az + right]! * u) * v;
    }
  }
  return { az: columns, rings: rows, map: out };
}
