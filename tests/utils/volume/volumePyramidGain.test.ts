import { describe, it, expect } from 'vitest';
import { volumePyramidGain } from '../../../src/utils/volume/volumePyramidGain';

const MCPM = {
  levelMax: [134143.296875, 81543.546875, 40429.76953125, 12616.5263671875],
  codeTop: 134143.296875,
} as const;
const MRS = { levelMax: [11272, 6090, 2702.28, 1187.88], codeTop: 11272 } as const;

describe('volumePyramidGain', () => {
  it("gain restores today's per-tier stretch", () => {
    expect(volumePyramidGain(MCPM, 1)).toBeCloseTo(1.044, 4);
    expect(volumePyramidGain(MCPM, 2)).toBeCloseTo(1.1131, 4);
    expect(volumePyramidGain(MRS, 1)).toBeCloseTo(1.0706, 4);
    expect(volumePyramidGain(MRS, 2)).toBeCloseTo(1.1807, 4);
  });
});
