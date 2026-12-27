import { defineLayer } from '../../services/engine/layer/defineLayer';
import { nebulaeLayerSettings } from './state/slices';
import { nebulaeVisibility } from './visibility';
import { NEBULA_SOURCE_ROWS } from './sources/nebulaSourceRows';
import { create } from './create';
import { destroy } from './destroy';
import { nebulaeAssetRows } from './volume/load/nebulaeAssetRows';

/** The nebulae Layer: nebulae as volumes baked from telescope images. It loads the pyramid near
 *  the nebula; it draws nothing yet. */
export const nebulaeLayer = defineLayer({
  name: 'nebulae',
  settings: nebulaeLayerSettings,
  visibility: nebulaeVisibility,
  sources: NEBULA_SOURCE_ROWS,
  create,
  destroy,
  passes: () => [],
  assets: nebulaeAssetRows,
});
