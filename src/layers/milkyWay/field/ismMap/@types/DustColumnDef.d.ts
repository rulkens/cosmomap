import type { ComputePipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { KeyedSpec } from '../../../../../@types/rendering/resources/KeyedSpec';
import type { StorageBufferSpec } from '../../../../../@types/rendering/resources/StorageBufferSpec';
import type { TextureSpec } from '../../../../../@types/rendering/resources/TextureSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';

/** The bakes off the ISM map that only Map's dust layer reads, and what they fill. */
export type DustColumnDef = RendererDef<
  Record<
    | 'dustColumnBake'
    | 'dustColumnMip'
    | 'dustShapeBake'
    | 'dustShapeMip'
    | 'dustWindowBake'
    | 'dustWindowMip',
    ComputePipelineSpec
  >,
  {
    /** The map-read dust layer's mipped column square: allocated by its first bake. */
    dustColumn: KeyedSpec<{ texture: TextureSpec }>;
    /** The layer's shape volume and the buffer that fills it; sized by `ensureDustMaps`. */
    dustShape: KeyedSpec<{ texture: TextureSpec }, number>;
    /** The bake's packed words, refilled mip by mip and copied into the volume above. */
    dustShapeScratch: KeyedSpec<{ buffer: StorageBufferSpec }>;
    /** `dustShapeBake.wesl`'s `DustShape`: rMax and the height H. */
    dustShapeParams: UniformBufferSpec;
    /** The map-read layer's camera window: sized by `ensureDustMaps`. */
    dustWindow: KeyedSpec<{ texture: TextureSpec }, number>;
    /** `dustWindowBake.wesl`'s `DustWindowBake`: rMax, H, voxel side, height step. */
    dustWindowParams: UniformBufferSpec;
    /** The world tiles one frame bakes. */
    dustWindowTiles: StorageBufferSpec;
  }
>;
