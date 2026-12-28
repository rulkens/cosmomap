import type { LayerCoreDeps } from '../../@types/engine/layer/LayerCoreDeps';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';

import { SLAB_REVERSED_Z, NEAR0 } from '../../services/engine/frame/slabs';
import { HDR_TARGET_FORMAT } from '../../data/renderTargetFormats';
import { createMilkyWayPickRenderer } from './picking/render/milkyWayPickRenderer';
import { createMilkyWayCloudRenderer } from './models/sprites/render/milkyWayCloudRenderer';
import { MILKY_WAY_ENTRY } from './sources/milky-way';
import { createExtinctedUpsampleRenderer } from '../../services/gpu/renderers/upsample/render/extinctedUpsampleRenderer';
import { createAdditiveUpsampleRenderer } from '../../services/gpu/renderers/upsample/render/additiveUpsampleRenderer';
import { createGalaxyFieldHost } from './models/field/host/utils/createGalaxyFieldHost';
import { milkyWayFieldHostTuningFor } from './models/field/host/utils/milkyWayFieldHostTuningFor';
import { DUST_MAP_FORMAT } from './models/field/host/data/dustMapFormat';

/**
 * the five handles, in construction order: the pick impostor, the
 * cloud's generation record, its two-pass renderer, the extincted and plain upsamples (shared by
 * the aggregate offscreen and the field targets), and the v2 field's host,
 * which allocates and compiles nothing until the field part is on.
 */
export async function create(deps: LayerCoreDeps): Promise<MilkyWayRuntime> {
  const pickCode = deps.pickCode(MILKY_WAY_ENTRY.id);
  const pickRenderer = createMilkyWayPickRenderer(deps.ctx.device, {
    reversedZ: SLAB_REVERSED_Z[NEAR0]!,
  });
  const cloudRenderer = createMilkyWayCloudRenderer(deps.ctx.device, {
    targetFormat: HDR_TARGET_FORMAT,
  });
  const extinctedUpsampleRenderer = createExtinctedUpsampleRenderer(deps.ctx.device, {
    targetFormat: HDR_TARGET_FORMAT,
  });
  const upsampleRenderer = createAdditiveUpsampleRenderer(deps.ctx.device, {
    targetFormat: HDR_TARGET_FORMAT,
  });
  const fieldHost = createGalaxyFieldHost(
    deps.ctx.device,
    { hdrFormat: HDR_TARGET_FORMAT, dustMapFormat: DUST_MAP_FORMAT },
    deps.requestRender,
    deps.requestRender,
  );
  const fieldTuningFor = milkyWayFieldHostTuningFor();
  return {
    pickCode,
    pickRenderer,
    // Generates nothing yet: `milkyWayPlanner` reconciles it on the live setting the first frame
    // v1 draws.
    cloud: { buffers: null, starCount: 0, inFlight: false, released: false },
    cloudRenderer,
    extinctedUpsampleRenderer,
    upsampleRenderer,
    fieldHost,
    fieldTuningFor,
    requestRender: deps.requestRender,
  };
}
