import { ISM_MAP_RINGS } from '../../ismMap/data/ismMapRings';
import type { DustNetInputs } from '../@types/DustNetInputs';
import type { DustNetSpec } from '../@types/DustNetSpec';

export function dustNetInputsOf(spec: DustNetSpec): DustNetInputs {
  const { guide, rMin, rMax, seed, radiusKpc, gridMin, gridMax, outerRadius } = spec;
  // The network runs in the guide's own frame, as trained: a guide resampled first comes out
  // smooth. The write pass resamples the column into the map's grid instead.
  const { az, rings, column } = guide;
  const span = Math.log(rMax / rMin);
  const inner = rMin / rMax;
  let sum = 0;
  let area = 0;
  for (let cell = 0; cell < column.length; cell++) {
    const weight = inner ** (-2 * (Math.floor(cell / az) / rings));
    sum += weight * column[cell]!;
    area += weight;
  }
  const mean = sum / area || 1;
  return {
    az,
    rings,
    guide: column.map((value) => value / mean) as Float32Array<ArrayBuffer>,
    seed,
    radiusKpc,
    span,
    // Layout radii count in the disc's outer radius, the ISM map in its grid's.
    ringStart: (Math.log(gridMin / outerRadius / rMin) / span) * ISM_MAP_RINGS,
    ringStep: Math.log(gridMax / gridMin) / span,
  };
}
