import type { PaletteCard } from '../../../@types/palette/PaletteCard';
import type { LayerSearchEntry } from '../../../@types/engine/layer/LayerSearchEntry';

/**
 * A focus card whose focus id matches a row gets that row's other names as tooltip aliases (the
 * row's `names` minus the card's own label); every other card has none. Pass only the `primary`
 * rows: every card asks on every render, and the catalog rows run to tens of thousands.
 */
export function cardAliases(
  card: PaletteCard,
  rows: readonly LayerSearchEntry[],
): readonly string[] {
  const { action } = card;
  if (action.kind !== 'focus') return [];
  const row = rows.find((r) => r.id === action.focusId);
  if (!row) return [];
  return row.names.filter((name) => name !== card.label);
}
