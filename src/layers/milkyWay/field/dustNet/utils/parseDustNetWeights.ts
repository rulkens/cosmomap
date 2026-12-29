import { DUST_NET_WEIGHT_COUNT } from '../data/dustNet.constants';

/** The weights file as floats; throws on anything else (a 200 can be the SPA fallback's HTML). */
export function parseDustNetWeights(bytes: ArrayBuffer): Float32Array<ArrayBuffer> {
  if (bytes.byteLength !== DUST_NET_WEIGHT_COUNT * 4) {
    throw new Error(
      `dust net weights: ${bytes.byteLength} bytes, expected ${DUST_NET_WEIGHT_COUNT * 4}`,
    );
  }
  const weights = new Float32Array(bytes);
  if (!weights.every(Number.isFinite)) throw new Error('dust net weights: a value is not finite');
  return weights;
}
