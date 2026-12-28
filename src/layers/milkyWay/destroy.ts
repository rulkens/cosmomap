import { destroyRenderer } from '../../services/gpu/destroyRenderer';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';

/** WebGPU frees nothing on GC, so every handle is released by hand. */
export function destroy(runtime: MilkyWayRuntime): void {
  for (const model of Object.values(runtime.models)) model.destroy();
  destroyRenderer(runtime.extinctedUpsampleRenderer);
  destroyRenderer(runtime.upsampleRenderer);
  destroyRenderer(runtime.pickRenderer);
}
