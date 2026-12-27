/** Risk: swelling changes how thick an arm is on the whole, runs wild, or reshuffles a seed. */
import { describe, expect, it } from 'vitest';
import type { GalaxyCurveNode } from '../../../../../../../src/@types/galaxy/GalaxyCurveNode';
import { keyedStream } from '../../../../../../../src/layers/milkyWay/field/drawnArms/utils/keyedStream';
import { inventedArmsOf } from '../../../../../../../src/layers/milkyWay/document/utils/invent/arms/inventedArmsOf';
import { swollenNodes } from '../../../../../../../src/layers/milkyWay/document/utils/invent/arms/swollenNodes';

// An arm of one width throughout, so any variation is the swelling's.
const arm: GalaxyCurveNode[] = Array.from({ length: 18 }, (_, i) => ({
  angle: i * 0.35,
  radius: 0.15 + i * 0.04,
  width: 0.05,
  contrast: 0.5,
}));
/** Mean width by length. */
const mean = (nodes: readonly GalaxyCurveNode[]) => {
  let [area, run] = [0, 0];
  for (let i = 1; i < nodes.length; i++) {
    const [a, b] = [nodes[i - 1]!, nodes[i]!];
    const arc = Math.hypot(b.radius - a.radius, (b.angle - a.angle) * a.radius);
    area += (arc * (a.width + b.width)) / 2;
    run += arc;
  }
  return area / run;
};

describe('swollenNodes', () => {
  it('keeps the mean width and varies about as much as traced arms do', () => {
    const ratios = Array.from({ length: 200 }, (_, seed) => {
      const swollen = swollenNodes(arm, keyedStream(seed, 'arm-1 width'));
      expect(mean(swollen)).toBeCloseTo(0.05, 10);
      const widths = swollen.map((node) => node.width);
      return Math.max(...widths) / Math.min(...widths);
    }).sort((a, b) => a - b);
    // Traced: 2.8 median.
    expect(ratios[100]).toBeGreaterThan(2);
    expect(ratios[100]).toBeLessThan(3.5);
    expect(ratios.at(-1)).toBeLessThan(6);
  });

  it('gives a seed the same galaxy every time', () => {
    const args = { seed: 11, hubbleType: 'SBb', bar: { angle: 0.4, length: 0.3 } };
    expect(inventedArmsOf(args)).toEqual(inventedArmsOf(args));
  });
});
