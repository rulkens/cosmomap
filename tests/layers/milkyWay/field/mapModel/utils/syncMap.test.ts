/**
 * Risk: Map writes the ISM textures the fluid writes, so a fluid run left standing lands over
 * Map's dust, and Field's row, seeing its request already answered, would draw Map's map.
 */
import { describe, expect, it, vi } from 'vitest';
import { syncMap } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/syncMap';

describe('syncMap', () => {
  it('drops the fluid run Field had asked for', () => {
    const release = vi.fn();
    const state = {
      dustColumn: { lastRequest: () => null },
      ismMap: { lastRequest: () => ({}), release },
      committed: null,
      active: false,
    };
    const modelSlot = { current: () => null, state: () => ({ kind: 'idle' }) };
    const none = {} as never;
    syncMap(none, state as never, none, none, modelSlot as never, () => {});
    expect(release).toHaveBeenCalled();
  });
});
