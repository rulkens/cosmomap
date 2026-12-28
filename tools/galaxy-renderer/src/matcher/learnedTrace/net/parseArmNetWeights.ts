import type { ArmNetLayer } from '../../../../@types/matcher/ArmNetLayer';

/** [inputs, outputs, size] in the order runArmNet uses and exportWeights.py writes them. */
const SHAPES: readonly (readonly [number, number, 1 | 3])[] = [
  [4, 12, 3],
  [12, 24, 3],
  [24, 24, 3],
  [24, 40, 3],
  [40, 40, 3],
  [40, 40, 3],
  [40, 56, 3],
  [56, 56, 3],
  [56, 56, 3],
  [56, 56, 3],
  [56, 56, 3],
  [96, 40, 3],
  [40, 40, 3],
  [64, 32, 3],
  [32, 32, 3],
  [32, 7, 1],
];

/** Little-endian float16: per layer the weights, then the biases. */
export function parseArmNetWeights(bytes: ArrayBufferView): ArmNetLayer[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 0;
  const read = (count: number): Float32Array => {
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++, at += 2) {
      const half = view.getUint16(at, true);
      const sign = half & 0x8000 ? -1 : 1;
      const exponent = (half >> 10) & 31;
      const mantissa = half & 1023;
      out[i] =
        sign *
        (exponent === 0 ? mantissa * 2 ** -24 : (1 + mantissa / 1024) * 2 ** (exponent - 15));
    }
    return out;
  };
  const layers = SHAPES.map(([inputs, outputs, size]) => ({
    inputs,
    outputs,
    size,
    weight: read(inputs * outputs * size * size),
    bias: read(outputs),
  }));
  if (at !== bytes.byteLength) throw new Error(`arm net weights: ${bytes.byteLength} bytes`);
  return layers;
}
