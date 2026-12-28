import type { LayerUiSection } from './LayerUiSection';
import type { LayerRow } from './LayerRow';
import type { LayerDetailCard } from './LayerDetailCard';

/**
 * LayerUiSlots — every panel surface a Layer's `ui` entries can target: its row in the layer
 * panels (`layerRow`), a DebugPanel section (`debug`) or one InfoCard arm (`detailCard`).
 * `LayerUiEntry` is derived from this map, so a new slot is added here once.
 */
export type LayerUiSlots = {
  layerRow: LayerRow;
  debug: LayerUiSection;
  detailCard: LayerDetailCard;
};
