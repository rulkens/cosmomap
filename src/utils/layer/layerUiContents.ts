import type { Layer } from '../../@types/engine/layer/Layer';
import type { LayerUiSlots } from '../../@types/engine/layer/LayerUiSlots';

/** Every composed Layer's contribution to one `LayerUiSlots` slot, in layer
 * then entry order — the order `DebugPanel` renders. */
export function layerUiContents<K extends keyof LayerUiSlots>(
  layers: readonly Layer<string, unknown>[],
  slot: K,
): readonly LayerUiSlots[K][] {
  return layers.flatMap((layer) =>
    (layer.ui ?? []).flatMap((entry) =>
      entry.slot === slot ? [entry.content as LayerUiSlots[K]] : [],
    ),
  );
}
