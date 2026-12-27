import type { ArmNetLayer } from '../../../../@types/matcher/ArmNetLayer';
import type { ArmNetPlanes } from '../../../../@types/matcher/ArmNetPlanes';

/**
 * torch's Conv2d with padding = dilation: azimuth (x) wraps, radius (y) repeats its edge.
 * The 3x3 taps share one pass over the output, which V8 runs several times faster than nine.
 */
export function convolve(
  input: ArmNetPlanes,
  layer: ArmNetLayer,
  stride = 1,
  dilation = 1,
): ArmNetPlanes {
  const { width, height, data } = input;
  const { inputs, outputs, size, weight, bias } = layer;
  const reach = size === 3 ? dilation : 0;
  const w = Math.floor((width - 1) / stride) + 1;
  const h = Math.floor((height - 1) / stride) + 1;
  const padded = width + 2 * reach;
  const tall = height + 2 * reach;
  const pad = new Float32Array(inputs * padded * tall);
  for (let c = 0; c < inputs; c++)
    for (let y = 0; y < tall; y++) {
      const from = c * width * height + Math.min(height - 1, Math.max(0, y - reach)) * width;
      const to = c * padded * tall + y * padded;
      for (let x = 0; x < padded; x++) pad[to + x] = data[from + ((x - reach + width) % width)]!;
    }

  const out = new Float32Array(outputs * w * h);
  for (let o = 0; o < outputs; o++) {
    const plane = out.subarray(o * w * h, (o + 1) * w * h);
    plane.fill(bias[o]!);
    for (let c = 0; c < inputs; c++) {
      const k = (o * inputs + c) * size * size;
      const base = c * padded * tall;
      if (size === 1) {
        const a = weight[k]!;
        for (let i = 0; i < w * h; i++) plane[i]! += a * pad[base + i]!;
        continue;
      }
      const a = weight[k]!;
      const b = weight[k + 1]!;
      const d = weight[k + 2]!;
      const e = weight[k + 3]!;
      const f = weight[k + 4]!;
      const g = weight[k + 5]!;
      const i0 = weight[k + 6]!;
      const i1 = weight[k + 7]!;
      const i2 = weight[k + 8]!;
      for (let y = 0; y < h; y++) {
        let top = base + y * stride * padded;
        let mid = top + reach * padded;
        let low = mid + reach * padded;
        for (let at = y * w, end = at + w; at < end; at++) {
          plane[at]! +=
            a * pad[top]! +
            b * pad[top + reach]! +
            d * pad[top + 2 * reach]! +
            e * pad[mid]! +
            f * pad[mid + reach]! +
            g * pad[mid + 2 * reach]! +
            i0 * pad[low]! +
            i1 * pad[low + reach]! +
            i2 * pad[low + 2 * reach]!;
          top += stride;
          mid += stride;
          low += stride;
        }
      }
    }
  }
  return { channels: outputs, height: h, width: w, data: out };
}
