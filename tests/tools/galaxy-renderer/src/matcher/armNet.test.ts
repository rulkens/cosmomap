import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { finishArmCurves } from '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/link/finishArmCurves';
import { parseArmNetWeights } from '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/net/parseArmNetWeights';
import { runArmNet } from '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/net/runArmNet';

const layers = parseArmNetWeights(
  readFileSync('tools/galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin'),
);
const floats = (name: string): Float32Array =>
  new Float32Array(new Uint8Array(readFileSync(`tests/fixtures/armNet/${name}.f32`)).buffer);

describe('arm network', () => {
  it('reproduces the trained network in PyTorch', () => {
    const out = runArmNet({ channels: 4, height: 32, width: 48, data: floats('input') }, layers);
    const expected = floats('output');
    let worst = 0;
    expected.forEach((v, i) => (worst = Math.max(worst, Math.abs(v - out.data[i]!))));
    expect(out.data).toHaveLength(expected.length);
    expect(worst).toBeLessThan(2e-3);
  });

  it('never returns a closed ring as an arm, and keeps a wound spiral', () => {
    const curve = (growth: number) => ({
      kind: 'arm' as const,
      parent: null,
      significance: 1,
      nodes: Array.from({ length: 80 }, (_, i) => ({
        angle: (i / 79) * 2.5 * Math.PI,
        radius: 0.2 * Math.exp((i / 79) * growth),
        width: 0.1,
        contrast: 1,
      })),
    });
    const contrast = new Float32Array([0.1]);
    const kept = finishArmCurves([curve(0.05), curve(1.5)], { contrast } as never);
    expect(kept).toHaveLength(1);
    expect(kept[0]!.nodes.at(-1)!.radius).toBeGreaterThan(0.8);
  });
});
