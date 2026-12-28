import { describe, it, expect } from 'vitest';
import { fake } from '../../helpers/fake';
import { sortLayerRows } from '../../../src/utils/layer/sortLayerRows';
import type { LayerRow } from '../../../src/@types/engine/layer/LayerRow';
import type { VisibilityEntry } from '../../../src/@types/engine/layer/VisibilityEntry';
import type { ShowEntry } from '../../../src/@types/engine/layer/ShowEntry';

const entry = (key: string, rest: Partial<ShowEntry> = {}): VisibilityEntry => ({ key, ...rest });
const ENTRIES: readonly VisibilityEntry[] = [
  entry('forever'),
  entry('foreverLater', { bands: { a: { in: [5, 6] } } }),
  // The farthest item decides: the band over `a` alone leaves `b` endless.
  entry('oneEndlessItem', { items: ['a', 'b'], bands: { a: { out: [1, 2], items: ['a'] } } }),
  entry('near', { bands: { a: { out: [1, 2] }, b: { out: [3, 4] } } }),
  entry('farther', { items: ['a', 'b'], bands: { a: { out: [3, 4] } } }),
];

describe('sortLayerRows', () => {
  it('orders by how far out a row still shows, then by where it starts, then as given', () => {
    const rows = ['foreverLater', 'forever', 'farther', 'oneEndlessItem', 'near'].map((toggle) =>
      fake<LayerRow>({ toggle: toggle as LayerRow['toggle'] }),
    );
    expect(sortLayerRows(rows, ENTRIES).map((row) => row.toggle)).toEqual([
      'near',
      'farther',
      'forever',
      'oneEndlessItem',
      'foreverLater',
    ]);
  });
});
