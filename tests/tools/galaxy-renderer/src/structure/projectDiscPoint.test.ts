import { describe, expect, it } from 'vitest';

import type { GalaxyDescription } from '../../../../../src/@types/galaxy/GalaxyDescription';
import { projectDiscPoint } from '../../../../../tools/galaxy-renderer/src/structure/projectDiscPoint';

// Screen x = world x, screen y = world y, w = 1: what the warp lifts shows as screen height.
const FRONT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const geometry = (warpStrength: number) =>
  ({ outerRadius: 1, warpStrength, warpTwist: 0, warpStartRadius: 0.5 }) as GalaxyDescription;

describe('projectDiscPoint', () => {
  it('lies on the warped disc, not the flat one', () => {
    const [, flat] = projectDiscPoint([0, 1], geometry(0), FRONT, 200, 200)!;
    const [, warped] = projectDiscPoint([0, 1], geometry(0.5), FRONT, 200, 200)!;
    expect(flat).toBe(100);
    expect(warped).toBeLessThan(90);
  });
});
