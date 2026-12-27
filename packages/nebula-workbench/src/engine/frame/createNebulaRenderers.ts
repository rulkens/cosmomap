import { compileAllSpecs } from '../../../../../src/services/gpu/compileAllSpecs';
import { ready } from '../../../../../src/services/gpu/ready';
import { createBloomRenderer } from '../../../../../src/services/gpu/renderers/bloom/render/bloomRenderer';
import { createCompositorRenderer } from '../../../../../src/services/gpu/renderers/compositor/render/compositorRenderer';
import { createOverUpsampleRenderer } from '../../../../../src/services/gpu/renderers/upsample/render/overUpsampleRenderer';
import { createNebulaRenderer } from '../../../../../src/layers/nebulae/march/render/nebulaRenderer';
import type { NebulaRenderers } from '../../../@types/engine/NebulaRenderers';

/** The march and the app's post chain, compiled before the first frame. */
export async function createNebulaRenderers(
  device: GPUDevice,
  swapFormat: GPUTextureFormat,
): Promise<NebulaRenderers> {
  const targetFormat: GPUTextureFormat = 'rgba16float';
  const nebula = createNebulaRenderer(device, { targetFormat });
  const over = createOverUpsampleRenderer(device, { targetFormat });
  const bloom = createBloomRenderer(device, { targetFormat });
  const compositor = createCompositorRenderer(device, {
    blend: 'replace',
    dstFormat: swapFormat,
    film: false,
  });
  await Promise.all([nebula, over, bloom, compositor].map(compileAllSpecs));
  return {
    nebula: ready(device, nebula)!,
    over: ready(device, over)!,
    bloom: ready(device, bloom)!,
    compositor: ready(device, compositor)!,
  };
}
