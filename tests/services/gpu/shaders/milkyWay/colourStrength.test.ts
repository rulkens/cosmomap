import { describe, expect, it } from 'vitest';
import {
  REFERENCE_WHITE,
  colourAtStrength,
  lumaOf,
} from '../../../../helpers/colour/jsColourAtStrength';

// Blue young light, an orange bulge, HII pink, a pure channel, a faint tail.
const SOURCES = [
  [0.5, 0.68, 1.0],
  [1.0, 0.66, 0.38],
  [1.0, 0.42, 0.55],
  [3.0, 0.0, 0.0],
  [1e-9, 2e-9, 3e-9],
];

describe('colourAtStrength', () => {
  it('returns the input itself at strength 1', () => {
    for (const source of SOURCES) expect(colourAtStrength(source, 1)).toBe(source);
  });

  it('keeps luminance at other strengths', () => {
    for (const source of SOURCES) {
      for (const strength of [1.5, 2, 3]) {
        const ratio = lumaOf(colourAtStrength(source, strength)) / lumaOf(source);
        expect(ratio).toBeCloseTo(1, 10);
      }
    }
  });

  it('leaves the reference white alone and moves a blue source further from it', () => {
    colourAtStrength(REFERENCE_WHITE, 2).forEach((v, i) =>
      expect(v).toBeCloseTo(REFERENCE_WHITE[i]!, 10),
    );
    const [r, , b] = colourAtStrength(SOURCES[0]!, 2);
    expect(b! / r!).toBeGreaterThan(SOURCES[0]![2]! / SOURCES[0]![0]!);
  });
});
