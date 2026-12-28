import { describe, expect, it } from 'vitest';

import { discExtent } from '../../../../tools/galaxy-dust/utils/discExtent';
import { keptExtent } from '../../../../tools/galaxy-dust/utils/keptExtent';

describe('discExtent', () => {
  // NGC 3626: rebuilt maps end 114.6" out, its published R25 is 88.3" (8.49 kpc).
  const rebuilt = discExtent(114.6, 19.834, 'Legacy Surveys');
  const published = {
    value: 8.491,
    unit: 'kpc' as const,
    source: { kind: 'measured' as const, from: '88.3 arcsec of its picture at 19.834 Mpc' },
  };

  it('is the full disc the maps span, in kpc', () => {
    expect(rebuilt.value).toBeCloseTo(11.02, 2);
  });

  it('is not put back to the published radius', () => {
    expect(keptExtent(published, rebuilt)).toBe(rebuilt);
    expect(keptExtent(published, published)).toBe(published);
    expect(keptExtent(published, undefined)).toBe(published);
  });
});
