import type { ComputePipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { KeyedSpec } from '../../../../../@types/rendering/resources/KeyedSpec';
import type { StorageBufferSpec } from '../../../../../@types/rendering/resources/StorageBufferSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';
import type { DustNetPass } from './DustNetPass';

/**
 * The learned dust refiner as data: its passes, its weights, and the buffers a build works in.
 * The work buffers (~45 MB) live only while a build runs; the two results, about 3 MB each,
 * are written in turn so a rebuild never overwrites the one being shown.
 */
export type DustNetDef = RendererDef<
  Record<DustNetPass['entry'] | 'write', ComputePipelineSpec>,
  {
    weights: StorageBufferSpec;
    /** One `DustNetParams` per dispatch of a build, at 256-byte strides. */
    params: UniformBufferSpec;
    writeParams: UniformBufferSpec;
    /** The guide, the two hidden states and the in-between columns of a build. */
    work: KeyedSpec<{ buffer: StorageBufferSpec }>;
    /** A finished column (1536x512 f32), and the guide the write pass reads with it. */
    results: KeyedSpec<{
      column: StorageBufferSpec;
      guide: StorageBufferSpec;
    }>;
  }
>;
