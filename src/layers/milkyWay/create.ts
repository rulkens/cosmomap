import type { LayerCoreDeps } from '../../@types/engine/layer/LayerCoreDeps';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';
import type { MilkyWaySettings } from './@types/MilkyWaySettings';

import { SLAB_REVERSED_Z, NEAR0 } from '../../services/engine/frame/slabs';
import { HDR_TARGET_FORMAT } from '../../data/renderTargetFormats';
import { createMilkyWayPickRenderer } from './picking/render/milkyWayPickRenderer';
import { MILKY_WAY_ENTRY } from './sources/milky-way';
import { createExtinctedUpsampleRenderer } from '../../services/gpu/renderers/upsample/render/extinctedUpsampleRenderer';
import { createAdditiveUpsampleRenderer } from '../../services/gpu/renderers/upsample/render/additiveUpsampleRenderer';
import { createSpritesModel } from './models/sprites/createSpritesModel';
import { createFieldModel } from './models/field/createFieldModel';
import { APP_FIELD_TARGET_IDS } from './models/field/data/appFieldTargetIds';
import { DUST_MAP_FORMAT } from './models/field/data/dustMapFormat.constants';
import { milkyWayFieldTuningFor } from './models/field/utils/milkyWayFieldTuningFor';
import { tunedModel } from './models/utils/tunedModel';

/** The models, each allocating and compiling nothing until it is synced, the composites and the pick. */
export async function create(deps: LayerCoreDeps): Promise<MilkyWayRuntime> {
  const { device } = deps.ctx;
  const pickCode = deps.pickCode(MILKY_WAY_ENTRY.id);
  const pickRenderer = createMilkyWayPickRenderer(device, { reversedZ: SLAB_REVERSED_Z[NEAR0]! });
  const extinctedUpsampleRenderer = createExtinctedUpsampleRenderer(device, {
    targetFormat: HDR_TARGET_FORMAT,
  });
  const upsampleRenderer = createAdditiveUpsampleRenderer(device, {
    targetFormat: HDR_TARGET_FORMAT,
  });
  const sprites = createSpritesModel(device, HDR_TARGET_FORMAT);
  const field = createFieldModel(
    device,
    { hdrFormat: HDR_TARGET_FORMAT, dustMapFormat: DUST_MAP_FORMAT },
    {
      targetIds: APP_FIELD_TARGET_IDS,
      onLanded: deps.requestRender,
      onModelLanded: deps.requestRender,
    },
  );
  return {
    models: {
      sprites: tunedModel(sprites, (settings: MilkyWaySettings) => settings.cloud),
      field: tunedModel(field, ({ field: { dust, exposure } }: MilkyWaySettings) =>
        milkyWayFieldTuningFor(dust, exposure),
      ),
    },
    fieldModelSlot: field.slot,
    pickRenderer,
    extinctedUpsampleRenderer,
    upsampleRenderer,
    pickCode,
  };
}
