import { describe, expect, it } from 'vitest';

import { captureExposureStack } from '../../../../../tools/galaxy-renderer/bench/utils/captureExposureStack';
import { linearSceneOf } from '../../../../../tools/galaxy-renderer/bench/utils/linearSceneOf';

/** One grey pixel of this light, as the 8-bit canvas holds it. */
const view = (light: number) => (exposure: number) => {
  const level = Math.min(255, Math.round(light * exposure * 255));
  return Promise.resolve(Uint8Array.of(level, level, level, 255));
};

describe('captureExposureStack', () => {
  it('goes on down until a starburst nucleus reads', async () => {
    const stack = await captureExposureStack(view(5000));
    expect(linearSceneOf(stack)[0]! / 5000).toBeCloseTo(1, 1);
  });

  it('adds no capture for a view the set exposures hold', async () => {
    const stack = await captureExposureStack(view(30));
    expect(stack[0]!.exposure).toBe(0.001);
  });
});
