import { describe, expect, it } from 'vitest';
import { PASS_ROWS } from '../../../../../tools/galaxy-renderer/src/data/passRows';
import { TIMING_SLOTS } from '../../../../../tools/galaxy-renderer/src/engine/timing/timingSlots';

describe('PASS_ROWS', () => {
  // A misspelt slot is silent: its row shows a dash for good.
  it('names only slots the engine times', () => {
    const named = Object.values(PASS_ROWS).flatMap((rows) => rows.flatMap((row) => row.slots));
    expect(named.filter((slot) => !TIMING_SLOTS.includes(slot))).toEqual([]);
  });
});
