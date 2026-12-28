import { describe, expect, it } from 'vitest';
import { tiltRatioOf } from '../../../../tools/galaxy-dust/utils/tiltRatioOf';

describe('tiltRatioOf', () => {
  it('lays a disc out at the tilt the app draws it with, however flat another survey saw it', () => {
    expect(tiltRatioOf(0.427, [0.253, 0.427])).toBe(0.427);
  });

  it('takes the flattest other ratio where the catalogue states none', () => {
    expect(tiltRatioOf(undefined, [0.6, 0.3])).toBe(0.3);
    expect(tiltRatioOf(undefined, [])).toBe(1);
  });
});
