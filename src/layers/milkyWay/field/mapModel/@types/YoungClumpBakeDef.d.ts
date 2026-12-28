import type { ComputePipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { StorageBufferSpec } from '../../../../../@types/rendering/resources/StorageBufferSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';
import type { YOUNG_CLUMP_BAKE_LAYOUTS } from '../../render/layouts/youngClumpBakeLayouts';

/** The young clumping's bake: its passes and the buffers they work in, dropped once it has run. */
export type YoungClumpBakeDef = RendererDef<
  Record<keyof typeof YOUNG_CLUMP_BAKE_LAYOUTS, ComputePipelineSpec>,
  {
    params: UniformBufferSpec;
    weights: StorageBufferSpec;
    field: StorageBufferSpec;
    /** The field sheared along x, for the column of slopes under work. */
    alongX: StorageBufferSpec;
    /** The column table, then each of its mips, not yet levelled. */
    columns: StorageBufferSpec;
    column1: StorageBufferSpec;
    column2: StorageBufferSpec;
    column3: StorageBufferSpec;
    column4: StorageBufferSpec;
    planeMeans: StorageBufferSpec;
    mean: StorageBufferSpec;
    /** One texture's bytes at a time, on their way into it. */
    stored: StorageBufferSpec;
  }
>;
