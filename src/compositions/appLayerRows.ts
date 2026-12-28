import { APP_COMPOSITION } from './app';
import { APP_VISIBILITY_REGISTRY } from './appVisibility';
import { layerUiContents } from '../utils/layer/layerUiContents';
import { sortLayerRows } from '../utils/layer/sortLayerRows';
import type { LayerRow } from '../@types/engine/layer/LayerRow';

const COMPOSED = layerUiContents(APP_COMPOSITION.layers, 'layerRow');

/** Every Layer's switches as the HUD lists them, near to far. */
export const APP_LAYER_ROWS: readonly LayerRow[] = sortLayerRows(COMPOSED, APP_VISIBILITY_REGISTRY);

// The dome remote keeps its two groups, in composition order: plain switches, and Layers.
export const APP_GUIDE_ROWS: readonly LayerRow[] = COMPOSED.filter((row) => !row.Component);
export const APP_SECTION_ROWS: readonly LayerRow[] = COMPOSED.filter((row) => row.Component);
