/**
 * One command-palette row a Layer publishes through `Layer.search`.
 * `id` is the row's FOCUS id — `actionForRow` focuses it verbatim, so it must
 * be what the Layer's own `focusId` row claims and decodes.
 * `primary` rows take `PRIMARY_TIEBREAK` and are uncapped; `catalog` rows share one cap after them.
 */
export type LayerSearchEntry = {
  readonly id: string;
  readonly names: readonly string[];
  readonly class: 'primary' | 'catalog';
  /** Category tag shown at the row's right edge; omitted means no chip. */
  readonly chip?: string;
  /** The row's picture; without one it shows the focus id's card shot, else a letter glyph. */
  readonly thumbnailUrl?: string;
  /** Searched as a last resort, after `names`; never shown. */
  readonly description?: string;
};
