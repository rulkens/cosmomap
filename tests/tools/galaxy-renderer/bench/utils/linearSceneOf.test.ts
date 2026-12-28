import { describe, expect, it } from 'vitest';

import { linearSceneOf } from '../../../../../tools/galaxy-renderer/bench/utils/linearSceneOf';
import { TRANSMIT_EXPOSURES } from '../../../../../tools/galaxy-renderer/bench/utils/transmitExposures.constants';

/** One grey pixel as the 8-bit canvas holds it under each exposure: whole levels, clipped at white. */
const captures = (light: number) =>
  TRANSMIT_EXPOSURES.map((exposure) => {
    const level = Math.min(255, Math.round(light * exposure * 255));
    return { rgba: Uint8Array.of(level, level, level, 255), exposure };
  });

describe('linearSceneOf', () => {
  it('gives back a light from the faint disc to a bright centre', () => {
    for (const light of [0.05, 0.3, 1, 3, 8, 30, 150, 700]) {
      expect(linearSceneOf(captures(light))[0]! / light).toBeCloseTo(1, 1);
    }
  });

  it('refuses a light that is white at every exposure', () => {
    expect(() => linearSceneOf(captures(5000))).toThrow(/clips/);
  });
});
