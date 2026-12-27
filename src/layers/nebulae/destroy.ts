import type { NebulaeRuntime } from './@types/NebulaeRuntime';
import { destroyRenderer } from '../../services/gpu/destroyRenderer';

/** WebGPU frees nothing on GC. The slots go first (releasing one aborts a fetch in flight, so no
 *  late commit lands), then the region host, which detaches its texture before it frees it; the renderers last. */
export function destroy(runtime: NebulaeRuntime): void {
  runtime.volume.release();
  runtime.jitterMaskSlot.release();
  runtime.regions.destroy();
  destroyRenderer(runtime.renderer);
  destroyRenderer(runtime.upsample);
}
