import type { ArmNetPlanes } from '../../../../@types/matcher/ArmNetPlanes';

/** Bilinear doubling (torch, align_corners = false): azimuth wraps, radius clamps. */
export function upsample2({ channels, width, height, data }: ArmNetPlanes): ArmNetPlanes {
  const w = 2 * width;
  const h = 2 * height;
  const out = new Float32Array(channels * w * h);
  for (let c = 0; c < channels; c++)
    for (let y = 0; y < h; y++) {
      const sy = Math.max(0, (y + 0.5) / 2 - 0.5);
      const y0 = Math.floor(sy);
      const fy = sy - y0;
      const low = c * width * height + y0 * width;
      const high = c * width * height + Math.min(height - 1, y0 + 1) * width;
      for (let x = 0; x < w; x++) {
        const sx = (x + 0.5) / 2 - 0.5;
        const floor = Math.floor(sx);
        const fx = sx - floor;
        const x0 = (floor + width) % width;
        const x1 = (floor + 1) % width;
        out[(c * h + y) * w + x] =
          (data[low + x0]! * (1 - fx) + data[low + x1]! * fx) * (1 - fy) +
          (data[high + x0]! * (1 - fx) + data[high + x1]! * fx) * fy;
      }
    }
  return { channels, height: h, width: w, data: out };
}
