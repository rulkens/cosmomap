import { defineLayer } from '../../services/engine/layer/defineLayer';
import { nebulaeLayerSettings } from './state/slices';
import { nebulaeVisibility } from './visibility';
import { NEBULA_SOURCE_ROWS } from './sources/nebulaSourceRows';
import { create } from './create';
import { destroy } from './destroy';
import { nebulaeAssetRows } from './volume/load/nebulaeAssetRows';
import { nebulaeRegionPlanner } from './volume/plan/nebulaeRegionPlanner';
import { nebulaAccumulationPlanner } from './frame';
import { nebulaPass } from './march/passes/nebulaPass';
import { nebulaUpsamplePass } from './march/passes/nebulaUpsamplePass';
import { NEBULA_TARGET_SCALE } from './march/data/nebulaTargetScale.constants';
import { HDR_TARGET_FORMAT } from '../../data/renderTargetFormats';

/** The nebulae Layer: nebulae as volumes baked from telescope images. It loads the pyramid near
 *  the nebula, streams its detail region, and marches it into the retained half-res `nebula` row.
 *  One toggle row in "Labels & Guides". */
export const nebulaeLayer = defineLayer({
  name: 'nebulae',
  settings: nebulaeLayerSettings,
  visibility: nebulaeVisibility,
  sources: NEBULA_SOURCE_ROWS,
  targets: [
    {
      id: 'nebula',
      format: HDR_TARGET_FORMAT,
      depth: null,
      scale: NEBULA_TARGET_SCALE,
      clearValue: { r: 0, g: 0, b: 0, a: 0 },
      // The running mean lives in the target across frames, one texture per view.
      retained: true,
    },
  ],
  create,
  destroy,
  planners: (runtime) => [nebulaeRegionPlanner(runtime), nebulaAccumulationPlanner(runtime)],
  // A typed handle onto the accumulation planner's result above (the store keys by planner name).
  passes: (runtime) => [
    nebulaPass(runtime, nebulaAccumulationPlanner(runtime)),
    nebulaUpsamplePass(runtime),
  ],
  assets: nebulaeAssetRows,
  // Not "Nebulae": that section already has a row of that name, for the nebulae's labels.
  ui: [{ slot: 'labelsAndGuides', content: { toggle: 'nebulae', label: '3D nebulae' } }],
});
