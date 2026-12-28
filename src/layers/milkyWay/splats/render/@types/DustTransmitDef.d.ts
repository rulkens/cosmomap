import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';

/** What the dust transmit reads of its renderer. */
export type DustTransmitDef = RendererDef<
  Record<'dustTransmit', RenderPipelineSpec>,
  {
    splatUniforms: UniformBufferSpec;
  }
>;
