import { describe, expect, it } from 'vitest';
import { oldColourOf } from '../../../../../../src/layers/milkyWay/field/lightGuide/utils/oldColourOf';

describe('oldColourOf', () => {
  it('leaves a cell bluer than an old population as blue as it was measured', () => {
    expect(oldColourOf(0.1, 0.05, 0.15)).toBeLessThan(0.1);
  });
});
