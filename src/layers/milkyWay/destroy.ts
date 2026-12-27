import { destroyRenderer } from '../../services/gpu/destroyRenderer';
import { destroyField } from './field/stages/utils/destroyField';
import { releaseGalaxyFieldHost } from './field/host/utils/releaseGalaxyFieldHost';
import { releaseMilkyWayCloud } from './cloud/utils/releaseMilkyWayCloud';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';

/**
 * WebGPU frees nothing on GC, so every handle is released by
 * hand, in reverse construction order.
 */
export function destroy(runtime: MilkyWayRuntime): void {
  const { rig, field, map, modelSlot, patches } = runtime.fieldHost;
  void patches.stop();
  modelSlot.cancel();
  map.modelSlot.cancel();
  releaseGalaxyFieldHost(runtime.fieldHost);
  destroyField(rig, field);
  destroyRenderer(runtime.extinctedUpsampleRenderer);
  destroyRenderer(runtime.upsampleRenderer);
  destroyRenderer(runtime.cloudRenderer);
  releaseMilkyWayCloud(runtime.cloud);
  destroyRenderer(runtime.pickRenderer);
}
