import type { LayerRow } from '../../@types/engine/layer/LayerRow';
import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';

/** Near to far, by the distance bands: how far out a row's entry still shows (the farthest of
 * its items; no `out` edge is forever), then where it first shows. Ties keep the given order. */
export function sortLayerRows(
  rows: readonly LayerRow[],
  entries: readonly VisibilityEntry[],
): readonly LayerRow[] {
  const spanOf = ({ toggle }: LayerRow) => {
    const entry = entries.find((e) => 'key' in e && e.key === toggle)!;
    const items = (entry.items ?? [undefined]).map((item) => {
      const bands = Object.values(entry.bands ?? {}).filter(
        (band) => band.items === undefined || (item !== undefined && band.items.includes(item)),
      );
      return {
        reach: Math.min(Infinity, ...bands.flatMap((band) => band.out?.[1] ?? [])),
        start: Math.max(0, ...bands.flatMap((band) => band.in?.[0] ?? [])),
      };
    });
    return {
      reach: Math.max(...items.map((item) => item.reach)),
      start: Math.min(...items.map((item) => item.start)),
    };
  };
  // `||` and not a sum: two endless reaches differ by NaN.
  return rows
    .map((row) => ({ row, ...spanOf(row) }))
    .sort((a, b) => (a.reach === b.reach ? 0 : a.reach - b.reach) || a.start - b.start)
    .map(({ row }) => row);
}
