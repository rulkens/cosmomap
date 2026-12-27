import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { DEFAULT_EXPOSURE } from '../../../../src/data/defaults';
import { HIGHLIGHT_SHOULDER } from '../../../../src/data/toneMapCurve';
import {
  FIELD_SHOULDER_EASE,
  FIELD_SHOULDER_KNEE,
  FIELD_WHITE_AT,
  FIELD_WHITEST,
  jsShoulder,
} from '../../../helpers/tonemap/jsShoulder';
import { reinhardExtended } from '../../../helpers/tonemap/jsToneCurves';

/** A warm nucleus, `luma` times its own unit. */
const warm = (luma: number) => [1.3 * luma, 0.95 * luma, 0.6 * luma];

/** What the screen gets: exposure, then the shoulder, then the default curve. */
const shown = (light: readonly number[], exposure: number) =>
  jsShoulder(
    light.map((c) => c * exposure),
    HIGHLIGHT_SHOULDER,
  ).map((c) => reinhardExtended(c, 1));

describe('the highlight shoulder', () => {
  it('leaves the default exposure the approved picture: the scene held at 0.4', () => {
    for (const luma of [0.1, 0.4, 1, 8, 40]) {
      const held = jsShoulder(warm(luma), 0.4).map((c) => reinhardExtended(c, DEFAULT_EXPOSURE));
      shown(warm(luma), DEFAULT_EXPOSURE).forEach((c, i) => expect(c).toBeCloseTo(held[i]!, 9));
    }
  });

  it('uncovers a nucleus, its gradient and its colour, when the exposure comes down', () => {
    const [skirt, inner, centre] = [3, 10, 30].map((luma) => shown(warm(luma), 0.1));
    expect(inner![0]! - skirt![0]!).toBeGreaterThan(0.15);
    expect(centre![0]! - inner![0]!).toBeGreaterThan(0.1);
    expect(centre![2]! / centre![0]!).toBeLessThan(0.85);
  });

  it('has a JS twin with its constants', () => {
    const shader = readFileSync('src/services/gpu/shaders/lib/highlightShoulder.wesl', 'utf8');
    const stated = (name: string) =>
      Number(new RegExp(`const ${name}: f32 = ([\\d.]+);`).exec(shader)![1]);
    expect(stated('SHOULDER_KNEE')).toBe(FIELD_SHOULDER_KNEE);
    expect(stated('SHOULDER_EASE')).toBe(FIELD_SHOULDER_EASE);
    expect(stated('WHITE_AT')).toBe(FIELD_WHITE_AT);
    expect(stated('WHITEST')).toBe(FIELD_WHITEST);
  });
});
