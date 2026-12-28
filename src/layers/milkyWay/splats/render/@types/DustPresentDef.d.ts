import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';

/** What the dust view’s present reads of its renderer. */
export type DustPresentDef = RendererDef<
  Record<'dustPresent', RenderPipelineSpec>,
  {
    fieldUniforms: UniformBufferSpec;
  }
>;
