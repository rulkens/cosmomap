import type { RenderPipelineSpec } from '../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../@types/rendering/RendererDef';
import type { FloatScratchSpec } from '../../../../@types/rendering/resources/FloatScratchSpec';
import type { SamplerSpec } from '../../../../@types/rendering/resources/SamplerSpec';
import type { TextureSpec } from '../../../../@types/rendering/resources/TextureSpec';
import type { UniformBufferSpec } from '../../../../@types/rendering/resources/UniformBufferSpec';
import type { VertexBufferSpec } from '../../../../@types/rendering/resources/VertexBufferSpec';

/** The pole-axis renderer's definition: one additive pipeline, two uniforms, one instance per axis. */
export type PoleAxisDef = RendererDef<
  { axes: RenderPipelineSpec },
  {
    /** Trail-occlusion block, written by `uploadTrailOcclusion` each draw. */
    occluders: UniformBufferSpec;
    uniforms: UniformBufferSpec;
    instances: VertexBufferSpec;
    ringSampler: SamplerSpec;
    /** Bound until the ring renderer holds a strip: 1x1 transparent. */
    placeholderRing: TextureSpec;
    /** Instance column: each axis's south tip. */
    south: FloatScratchSpec;
    /** Instance column: each axis's north tip. */
    north: FloatScratchSpec;
    /** Instance column: each axis's tint. */
    color: FloatScratchSpec;
    /** Instance column: each axis's opacity. */
    opacity: FloatScratchSpec;
    /** Instance column: each axis's ring span. */
    ringRadii: FloatScratchSpec;
  }
>;
