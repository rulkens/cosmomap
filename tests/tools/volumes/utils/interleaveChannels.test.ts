import { describe, expect, it } from 'vitest';
import { interleaveChannels } from '../../../../tools/volumes/utils/interleaveChannels';

describe('interleaveChannels', () => {
  it('puts four planes side by side per voxel; one plane stays as it is', () => {
    const planes = [1, 2, 3, 4].map((c) => Uint8Array.of(c * 10, c * 10 + 1));
    expect([...interleaveChannels(planes)]).toEqual([10, 20, 30, 40, 11, 21, 31, 41]);
    expect(interleaveChannels([planes[0]!])).toBe(planes[0]);
  });
});
