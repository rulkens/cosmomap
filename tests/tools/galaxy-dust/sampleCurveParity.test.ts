import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sampleCurve } from '../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';

const nodes = [0, 0.2, 1.4, 1.5, 3.3].map((angle, i) => ({
  angle,
  radius: 0.2 + angle / 5,
  width: [0.05, 0.11, 0.02, 0.09, 0.04][i]!,
  contrast: 0.5,
  ...(i === 1 ? { unsure: true as const } : {}),
}));

describe('the Python port of sampleCurve', () => {
  it('draws the same line', () => {
    const code =
      'import json, sys; from sampleCurve import sample_curve; print(json.dumps(sample_curve(json.load(sys.stdin))))';
    const out = execFileSync('python3', ['-B', '-c', code], {
      cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust/fitArms'),
      input: JSON.stringify(nodes),
    });
    const theirs = JSON.parse(out.toString()) as typeof nodes;
    const ours = sampleCurve(nodes);
    expect(theirs).toHaveLength(ours.length);
    theirs.forEach((n, i) => {
      for (const key of ['angle', 'radius', 'width', 'contrast'] as const) {
        expect(n[key]).toBeCloseTo(ours[i]![key], 9);
      }
      expect(n.unsure).toBe(ours[i]!.unsure);
    });
  });
});
