import type { RenderPipelineSpec } from '../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../@types/rendering/RendererDef';
import type { MeshBuffersSpec } from '../../../../@types/rendering/resources/MeshBuffersSpec';
import type { SamplerSpec } from '../../../../@types/rendering/resources/SamplerSpec';
import type { TextureSpec } from '../../../../@types/rendering/resources/TextureSpec';
import type { UniformBufferSpec } from '../../../../@types/rendering/resources/UniformBufferSpec';

/** The nebula march. `march0/1/2` are the REGION variants (base only, steady, fading). The volume
 *  and region textures are the caller's; the caller also fills `jitterMask`. */
export type NebulaDef = RendererDef<
  {
    march0: RenderPipelineSpec;
    march1: RenderPipelineSpec;
    march2: RenderPipelineSpec;
    decay: RenderPipelineSpec;
  },
  {
    /** The unit cube the march is drawn over. */
    cube: MeshBuffersSpec<'positions'>;
    /** r8unorm, BLUE_NOISE_MASK_SIZE wide, slices stacked vertically. */
    jitterMask: TextureSpec;
    /** One block per view slot: dome faces draw before one submit. */
    uniforms: UniformBufferSpec;
    regionUniforms: UniformBufferSpec;
    /** Bound whenever no region draws: the layout is shared, so group 1 must be set. */
    regionPlaceholder: TextureSpec;
    volumeSampler: SamplerSpec;
    regionSampler: SamplerSpec;
  }
>;
