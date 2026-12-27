import { describe, expect, it } from 'vitest';

import { mergeMeasurements } from '../../../../tools/galaxy-dust/utils/mergeMeasurements';

const of = (value: number, kind: 'measured' | 'published' | 'edited') => ({
  'bar.length': { value, source: { kind, from: kind } },
});

describe('mergeMeasurements', () => {
  it('takes a bar length from the owner, then a publication, then our fit', () => {
    const files = { a: of(1, 'measured'), b: of(2, 'published') };
    expect(mergeMeasurements(files).get('bar.length')!.value).toBe(2);
    expect(mergeMeasurements({ ...files, c: of(3, 'edited') }).get('bar.length')!.value).toBe(3);
  });
});
