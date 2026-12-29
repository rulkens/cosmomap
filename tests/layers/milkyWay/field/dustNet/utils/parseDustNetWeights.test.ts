/** Risk: a re-exported or truncated weights file, or an HTML fallback, reaching the GPU. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  DUST_NET_LAYER_BASES,
  DUST_NET_WEIGHT_COUNT,
} from '../../../../../../src/layers/milkyWay/field/dustNet/data/dustNet.constants';
import { parseDustNetWeights } from '../../../../../../src/layers/milkyWay/field/dustNet/utils/parseDustNetWeights';

const committed = (): ArrayBuffer => new Uint8Array(readFileSync('public/lut/dustNet.bin')).buffer;

describe('parseDustNetWeights', () => {
  it('reads the committed file, whose size matches the shader layer layout', () => {
    expect(parseDustNetWeights(committed())).toHaveLength(DUST_NET_WEIGHT_COUNT);
    // Last layer: one bias vec4, then 9 taps x 6 input groups x a mat4x4.
    expect((DUST_NET_LAYER_BASES[5] + 1 + 9 * 6 * 4) * 4).toBe(DUST_NET_WEIGHT_COUNT);
  });

  it('refuses a wrong size and a value that is not finite', () => {
    expect(() => parseDustNetWeights(committed().slice(4))).toThrow('bytes');
    const broken = committed();
    new Float32Array(broken)[7] = NaN;
    expect(() => parseDustNetWeights(broken)).toThrow('finite');
  });
});
