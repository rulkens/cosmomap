import type { ArmDisc } from '../../../../@types/matcher/ArmDisc';
import type { DustScoreImage } from '../../../../@types/matcher/DustScoreImage';
import type { GalaxyStructureTraceOptions } from '../../../../@types/matcher/GalaxyStructureTraceOptions';
import {
  ARM_NET_COLUMNS,
  ARM_NET_MIN_RADIUS,
  ARM_NET_ROWS,
  ARM_NET_STEP_AZIMUTH,
  ARM_NET_STEP_LN,
  ARM_NET_WORK_RADIUS,
} from '../learnedTrace.constants';
import { shrinkImage } from './shrinkImage';

const SUB = 3;

/** Image -> deprojected log-polar grid, each cell the mean of the seen ones of 3x3 samples. */
export function sampleArmDisc(
  image: DustScoreImage,
  options: GalaxyStructureTraceOptions = {},
): ArmDisc {
  const { inclination = 0, majorAxisAngle = 0, innerRadius = 0 } = options;
  const seen = options.coverage ?? image.validity;
  const scale = Math.min(1, ARM_NET_WORK_RADIUS / image.radius);
  const source = shrinkImage(image.column, image.width, image.height, scale);
  const mask =
    seen &&
    shrinkImage(
      Float32Array.from(seen, (v) => (v ? 1 : 0)),
      image.width,
      image.height,
      scale,
    );
  const { width, height, data } = source;
  const centerX = (image.centerX + 0.5) * scale - 0.5;
  const centerY = (image.centerY + 0.5) * scale - 0.5;
  const radius = image.radius * scale;
  const cos = Math.cos(majorAxisAngle);
  const sin = Math.sin(majorAxisAngle);
  const squash = Math.cos(inclination);

  const value = new Float32Array(ARM_NET_ROWS * ARM_NET_COLUMNS);
  const covered = new Uint8Array(value.length);
  for (let row = 0; row < ARM_NET_ROWS; row++)
    for (let col = 0; col < ARM_NET_COLUMNS; col++) {
      let sum = 0;
      let count = 0;
      for (let i = 0; i < SUB; i++) {
        const r = ARM_NET_MIN_RADIUS * Math.exp((row + (i + 0.5) / SUB) * ARM_NET_STEP_LN);
        if (r < innerRadius) continue;
        for (let j = 0; j < SUB; j++) {
          const azimuth = (col + (j + 0.5) / SUB) * ARM_NET_STEP_AZIMUTH;
          const x = r * Math.cos(azimuth);
          const y = r * Math.sin(azimuth) * squash;
          const px = centerX + radius * (cos * x - sin * y);
          const py = centerY + radius * (sin * x + cos * y);
          if (px < -0.5 || py < -0.5 || px >= width - 0.5 || py >= height - 0.5) continue;
          const cx = Math.min(width - 1, Math.max(0, px));
          const cy = Math.min(height - 1, Math.max(0, py));
          const x0 = Math.floor(cx);
          const y0 = Math.floor(cy);
          const x1 = Math.min(width - 1, x0 + 1);
          const y1 = Math.min(height - 1, y0 + 1);
          const fx = cx - x0;
          const fy = cy - y0;
          if (mask && mask.data[Math.round(cy) * width + Math.round(cx)]! < 0.99) continue;
          sum +=
            (data[y0 * width + x0]! * (1 - fx) + data[y0 * width + x1]! * fx) * (1 - fy) +
            (data[y1 * width + x0]! * (1 - fx) + data[y1 * width + x1]! * fx) * fy;
          count++;
        }
      }
      const at = row * ARM_NET_COLUMNS + col;
      covered[at] = count > (SUB * SUB) / 2 ? 1 : 0;
      value[at] = covered[at] ? sum / count : 0;
    }
  return { value, covered };
}
