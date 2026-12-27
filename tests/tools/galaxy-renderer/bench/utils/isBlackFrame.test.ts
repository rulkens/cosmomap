import { describe, expect, it } from 'vitest';
import { isBlackFrame } from '../../../../../tools/galaxy-renderer/bench/utils/isBlackFrame';

describe('isBlackFrame', () => {
  it('ignores alpha', () => {
    expect(isBlackFrame(Uint8Array.from([0, 0, 0, 255, 0, 0, 0, 255]))).toBe(true);
  });

  it('sees one lit channel of one pixel', () => {
    expect(isBlackFrame(Uint8Array.from([0, 0, 0, 255, 0, 0, 1, 255]))).toBe(false);
  });
});
