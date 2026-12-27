import type { TargetFormatOptions } from '../../../../../@types/rendering/TargetFormatOptions';
import type { UpsampleRenderer } from '../../../../../@types/rendering/UpsampleRenderer';
import { createRenderer } from '../../../createRenderer';
import { rendererDef } from '../../../rendererDef';
import { UPSAMPLE_SAMPLER } from './samplers/upsampleSampler';
import { overUpsamplePipeline } from './pipelines/overUpsamplePipeline';

/**
 * overUpsampleRenderer — `additiveUpsampleRenderer`'s blit (same shader, layout and sampler)
 * blended premultiplied-over, so the offscreen also dims what is behind it. The offscreen must
 * hold premultiplied colour with alpha = opacity, already composited (not a sum of contributors
 * that each expect to add), and be bandlimited for its resolution.
 */
export function createOverUpsampleRenderer(
  device: GPUDevice,
  opts: TargetFormatOptions,
): UpsampleRenderer {
  return createRenderer(
    device,
    rendererDef({
      label: 'overUpsample',
      pipelines: { upsample: overUpsamplePipeline(opts) },
      resources: { sampler: UPSAMPLE_SAMPLER },
    }),
  );
}
