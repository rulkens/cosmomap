import type { DustScoreImage } from '../../../../@types/matcher/DustScoreImage';
import { halveImage } from './halveImage';
import { sampleBilinear } from '../../../../../utils/image/sampleBilinear';
import { TRACE_COLUMNS, TRACE_ROWS, TRACE_STEP } from '../structureTrace.constants';

/**
 * Image -> deprojected log-polar grid (rows: ln radius up to 1; columns: azimuth), with each
 * sample read from the mip level that matches its footprint.
 */
export function sampleDiscLogPolar(
  image: DustScoreImage,
  inclination: number,
  majorAxisAngle: number,
): Float32Array {
  const levels = [{ width: image.width, height: image.height, data: image.column }];
  while (Math.min(levels.at(-1)!.width, levels.at(-1)!.height) > 16)
    levels.push(halveImage(levels.at(-1)!));

  const cos = Math.cos(majorAxisAngle);
  const sin = Math.sin(majorAxisAngle);
  const squash = Math.cos(inclination);
  const out = new Float32Array(TRACE_ROWS * TRACE_COLUMNS);
  for (let row = 0; row < TRACE_ROWS; row++) {
    const radius = Math.exp((row - (TRACE_ROWS - 1)) * TRACE_STEP);
    const footprint = Math.max(radius * image.radius * TRACE_STEP * 0.8, 1);
    const want = Math.min(Math.log2(footprint), levels.length - 1);
    const fine = Math.floor(want);
    const blend = want - fine;
    for (let col = 0; col < TRACE_COLUMNS; col++) {
      const x = radius * Math.cos(col * TRACE_STEP);
      const y = radius * Math.sin(col * TRACE_STEP) * squash;
      const px = image.centerX + image.radius * (cos * x - sin * y);
      const py = image.centerY + image.radius * (sin * x + cos * y);
      let value = 0;
      for (let level = fine; level <= Math.min(fine + 1, levels.length - 1); level++) {
        const weight = level === fine ? 1 - blend : blend;
        if (weight === 0) continue;
        const { data, width, height } = levels[level]!;
        const scale = 2 ** level;
        value +=
          weight *
          sampleBilinear(data, width, height, (px + 0.5) / scale - 0.5, (py + 0.5) / scale - 0.5);
      }
      out[row * TRACE_COLUMNS + col] = value;
    }
  }
  return out;
}
