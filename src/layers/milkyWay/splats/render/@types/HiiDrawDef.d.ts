import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { ResizableBufferSpec } from '../../../../../@types/rendering/resources/ResizableBufferSpec';
import type { SamplerSpec } from '../../../../../@types/rendering/resources/SamplerSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';

/** What the HII splat reads of its renderer: one header per tier, so no tier sizes another’s footprint. */
export type HiiDrawDef = RendererDef<
  Record<'hiiYoung' | 'hiiErosion' | 'hiiExtras', RenderPipelineSpec>,
  {
    hiiUniforms: UniformBufferSpec;
    shellsUniforms: UniformBufferSpec;
    youngUniforms: UniformBufferSpec;
    digUniforms: UniformBufferSpec;
    hiiComps: ResizableBufferSpec;
    dustMapSampler: SamplerSpec;
  }
>;
