import { APP_COMPOSITION } from './app';
import { layerUiContents } from '../utils/layer/layerUiContents';
import type { LayerRow } from '../@types/engine/layer/LayerRow';

/** Every Layer's switches, in composition order. */
export const APP_LAYER_ROWS: readonly LayerRow[] = layerUiContents(
  APP_COMPOSITION.layers,
  'layerRow',
);

// The panels and the dome remote keep two groups: plain switches, and sections with settings.
export const APP_GUIDE_ROWS: readonly LayerRow[] = APP_LAYER_ROWS.filter((row) => !row.Component);
export const APP_SECTION_ROWS: readonly LayerRow[] = APP_LAYER_ROWS.filter((row) => row.Component);
