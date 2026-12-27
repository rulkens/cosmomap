import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The shader's own light quantiles, so an edit of them is held to the integral.
const source = readFileSync(
  new URL(
    '../../../../src/services/gpu/shaders/milkyWay/field/layerTransmit.wesl',
    import.meta.url,
  ),
  'utf8',
);
const nodes = /LIGHT_QUANTILES_ATANH\s*=\s*vec3<f32>\(([^)]+)\)/
  .exec(source)![1]!
  .split(',')
  .map(Number);
const QUANTILES = [0, ...nodes.map(Math.tanh), 1];

const [, a, b] = /\/ \(heights \* heights \+ ([\d.]+) \* heights \+ ([\d.]+)\)/.exec(source)!;
const screenShare = (heights: number) =>
  Math.max((heights * (heights - 1)) / (heights ** 2 + +a! * heights + +b!), 0);

const ratio = (depth: number) => (depth < 1e-4 ? 1 : -Math.expm1(-depth) / depth);
const share = (u: number, heights: number) => (u >= 1 ? 1 : Math.tanh(heights * Math.atanh(u)));

/** What the shader sums: the seen share of a column `tau` of a layer `heights` times the dust's. */
function approximate(tau: number, heights: number): number {
  const half = tau / 2;
  let front = 0;
  let back = 0;
  QUANTILES.slice(1).forEach((to, i) => {
    const from = QUANTILES[i]!;
    const [a, b] = [share(from, heights), share(to, heights)];
    front += (to - from) * Math.exp(-half * (1 - b)) * ratio(half * (b - a));
    back += (to - from) * Math.exp(-half * a) * ratio(half * (b - a));
  });
  return (front + Math.exp(-half) * back) / 2;
}

/** The same by a fine sum over height: sech^2 light and dust, the eye above. */
function integral(tau: number, heights: number): number {
  let seen = 0;
  let light = 0;
  for (let i = 0; i <= 40000; i++) {
    // Heights in the dust's sech^2 height, far enough for the tallest light.
    const z = (i / 40000 - 0.5) * 24 * Math.max(1, heights);
    const weight = 1 / Math.cosh(z / heights) ** 2;
    light += weight;
    seen += weight * Math.exp(-tau * 0.5 * (1 - Math.tanh(z)));
  }
  return seen / light;
}

describe('layerTransmit', () => {
  it('is the even mix where light and dust share a height', () => {
    for (const tau of [0.1, 1, 8, 30]) expect(approximate(tau, 1)).toBeCloseTo(ratio(tau), 6);
  });

  // A slanted ray only lengthens tau, so tau covers the slopes too.
  it('follows the integral over height for light thinner and taller than the dust', () => {
    for (const heights of [0.4, 0.7, 1.15, 2, 2.9, 5, 9, 12]) {
      for (const tau of [0, 0.3, 1, 2, 4, 8, 16, 30]) {
        expect(Math.abs(approximate(tau, heights) - integral(tau, heights))).toBeLessThan(0.03);
      }
    }
  });

  it('has a whole-column form as close, a blend of the even mix and a screen', () => {
    for (const heights of [1, 1.15, 1.5, 2, 2.9, 4, 5, 9, 12]) {
      for (const tau of [0, 0.3, 1, 2, 4, 8, 16, 30]) {
        const screen = (1 + Math.exp(-tau)) / 2;
        const whole = ratio(tau) + screenShare(heights) * (screen - ratio(tau));
        expect(Math.abs(whole - integral(tau, heights))).toBeLessThan(0.025);
      }
    }
  });
});
