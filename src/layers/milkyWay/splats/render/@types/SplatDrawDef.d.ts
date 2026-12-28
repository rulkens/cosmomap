import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { ResizableBufferSpec } from '../../../../../@types/rendering/resources/ResizableBufferSpec';
import type { SamplerSpec } from '../../../../../@types/rendering/resources/SamplerSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';

/** What the emission splat reads of its renderer. */
export type SplatDrawDef = RendererDef<
  Record<'fieldSplat', RenderPipelineSpec>,
  {
    fieldUniforms: UniformBufferSpec;
    fieldComps: ResizableBufferSpec;
    dustMapSampler: SamplerSpec;
  }
>;
