import { describe, expect, it } from 'vitest';

import { decodeGalaxyMap } from '../../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../../src/utils/galaxy/encodeGalaxyMap';
import { moveCentreLight } from '../../../../tools/galaxy-dust/utils/moveCentreLight';

const grid = { kind: 'polar', columns: 32, rings: 16, rMin: 0.02 } as const;
const flat = (value: number, kind: 'light' | 'colour') =>
  encodeGalaxyMap(new Float32Array(32 * 16).fill(value), grid, kind);

describe('moveCentreLight', () => {
  it('never digs a ring below the level between its arms', () => {
    const maps = { old: flat(1, 'light'), young: flat(1, 'light'), colour: flat(0.6, 'colour') };
    const huge = [{ light: 50, gr: 0.8, at: 0, along: 0.3, across: 0.1, angle: 0 }];

    const moved = moveCentreLight(
      maps as never,
      { light: 1, youngShare: 0, gr: 0.6 } as never,
      [],
      huge,
    );

    expect(Math.min(...decodeGalaxyMap(moved.maps.old, 'light'))).toBeGreaterThan(0.3);
  });
});
