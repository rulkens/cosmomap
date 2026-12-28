import { destroyRenderer } from '../../services/gpu/destroyRenderer';
import { destroyField } from './models/field/stages/utils/destroyField';
import { releaseMilkyWayCloud } from './models/sprites/utils/releaseMilkyWayCloud';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';

/**
 * WebGPU frees nothing on GC, so every handle is released by
 * hand, in reverse construction order.
 */
export function destroy(runtime: MilkyWayRuntime): void {
  runtime.fieldHost.modelSlot.cancel();
  destroyField(runtime.fieldHost.rig, runtime.fieldHost.field);
  destroyRenderer(runtime.extinctedUpsampleRenderer);
  destroyRenderer(runtime.upsampleRenderer);
  destroyRenderer(runtime.cloudRenderer);
  releaseMilkyWayCloud(runtime.cloud);
  destroyRenderer(runtime.pickRenderer);
}
