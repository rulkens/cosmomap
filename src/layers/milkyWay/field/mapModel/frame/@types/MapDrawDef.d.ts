import type { RenderPipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../../../@types/rendering/RendererDef';
import type { KeyedSpec } from '../../../../../../@types/rendering/resources/KeyedSpec';
import type { SamplerSpec } from '../../../../../../@types/rendering/resources/SamplerSpec';
import type { TextureSpec } from '../../../../../../@types/rendering/resources/TextureSpec';
import type { UniformBufferSpec } from '../../../../../../@types/rendering/resources/UniformBufferSpec';

/** What only Map draws with. The splats are the field's with `MAP_LANES` on. */
export type MapDrawDef = RendererDef<
  Record<
    'fieldSplat' | 'hiiErosion' | 'lightMapLayer' | 'dustLayer' | 'dustSharpen' | 'starPoints',
    RenderPipelineSpec
  >,
  {
    dustLayerUniforms: UniformBufferSpec;
    /** Anisotropic: a layer tap filters the column along its stretch of the ray. */
    dustColumnSampler: SamplerSpec;
    dustWindowSampler: SamplerSpec;
    /** The light map of a galaxy drawn from a light guide: rewritten by the `upload:light` row. */
    lightMap: KeyedSpec<{ texture: TextureSpec }, number>;
    lightMapUniforms: UniformBufferSpec;
    centralLightUniforms: UniformBufferSpec;
    lightMapSampler: SamplerSpec;
    /** The unresolved stars' block (`starBlockTexels`), written once, when the renderer is made. */
    starBlockTexture: TextureSpec;
    starBlockSampler: SamplerSpec;
    /** The young light's clumping (`bakeYoungClump`), written with the star block. */
    youngClumpFieldTexture: TextureSpec;
    youngClumpColumnTexture: TextureSpec;
    youngClumpSampler: SamplerSpec;
    starPointsUniforms: UniformBufferSpec;
    starGlowUniforms: UniformBufferSpec;
  }
>;
