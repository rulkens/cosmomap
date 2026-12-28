import { describe, expect, it } from 'vitest';

import { withBarClass } from '../../../../tools/galaxy-shapes/utils/withBarClass';

describe('withBarClass', () => {
  it('bars a coarse spiral type whose classification has a strong bar, behind a ring too', () => {
    expect(withBarClass('Sbc', 'SB(rs)ab')).toBe('SBbc');
    expect(withBarClass('Sb', "(_RL,R')SB(rs,bl)a")).toBe('SBb');
  });

  it('leaves weak bars, lenticulars and unclassified galaxies as they are', () => {
    expect(withBarClass('Sb', 'SA_B(s)bc')).toBe('Sb');
    expect(withBarClass('S0', 'SB0^-')).toBe('S0');
    expect(withBarClass('Sc', undefined)).toBe('Sc');
  });
});
