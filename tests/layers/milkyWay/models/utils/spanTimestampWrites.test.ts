import { describe, it, expect, vi } from 'vitest';

import { spanTimestampWrites } from '../../../../../src/layers/milkyWay/models/utils/spanTimestampWrites';

const QUERY_SET = { label: 'timing' } as unknown as GPUQuerySet;

function claimSpy() {
  return vi.fn(() => ({
    timestampWrites: {
      querySet: QUERY_SET,
      beginningOfPassWriteIndex: 4,
      endOfPassWriteIndex: 5,
    },
  }));
}

describe('spanTimestampWrites', () => {
  it('brackets the first and last encoded pass with one claim', () => {
    const claim = claimSpy();
    const writes = spanTimestampWrites(claim);
    expect(writes('dustMap', false)).toEqual({
      querySet: QUERY_SET,
      beginningOfPassWriteIndex: 4,
    });
    expect(writes('field', false)).toBeUndefined();
    expect(writes('young', true)).toEqual({ querySet: QUERY_SET, endOfPassWriteIndex: 5 });
    expect(claim).toHaveBeenCalledTimes(1);
  });

  it('a single pass gets both indices', () => {
    expect(spanTimestampWrites(claimSpy())('field', true)).toEqual({
      querySet: QUERY_SET,
      beginningOfPassWriteIndex: 4,
      endOfPassWriteIndex: 5,
    });
  });

  it('never claims when no pass asks', () => {
    const claim = claimSpy();
    spanTimestampWrites(claim);
    expect(claim).not.toHaveBeenCalled();
  });
});
