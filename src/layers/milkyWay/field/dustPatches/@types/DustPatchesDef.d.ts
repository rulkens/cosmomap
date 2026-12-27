import type { ComputePipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import type { ReadbackBufferSpec } from '../../../../../@types/rendering/resources/ReadbackBufferSpec';
import type { ResizableBufferSpec } from '../../../../../@types/rendering/resources/ResizableBufferSpec';
import type { StorageBufferSpec } from '../../../../../@types/rendering/resources/StorageBufferSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { BlurEntry } from './entries/BlurEntry';
import type { RingSumsEntry } from './entries/RingSumsEntry';
import type { HoldEntry } from './entries/HoldEntry';
import type { DrawnEntry } from './entries/DrawnEntry';
import type { DetailEntry } from './entries/DetailEntry';
import type { AmountsEntry } from './entries/AmountsEntry';
import type { LightEntry } from './entries/LightEntry';
import type { DustPatchesEntry } from './entries/DustPatchesEntry';
import type { FlowEntry } from './entries/FlowEntry';

export type DustPatchesDef = RendererDef<
  Record<
    | DustPatchesEntry
    | BlurEntry
    | FlowEntry
    | RingSumsEntry
    | HoldEntry
    | DetailEntry
    | AmountsEntry
    | LightEntry
    | DrawnEntry,
    ComputePipelineSpec
  >,
  {
    params: UniformBufferSpec;
    /** The library, uploaded by the first job and kept. */
    cells: ResizableBufferSpec;
    galaxies: ResizableBufferSpec;
    centres: ResizableBufferSpec;
    targets: ResizableBufferSpec;
    blocks: ResizableBufferSpec;
    canvas: ResizableBufferSpec;
    scratch: ResizableBufferSpec;
    maps: UniformBufferSpec;
    offsets: StorageBufferSpec;
    flowKernel: StorageBufferSpec;
    terms: ResizableBufferSpec;
    blurTmp: ResizableBufferSpec;
    blurred: ResizableBufferSpec;
    amountsKernel: ResizableBufferSpec;
    lightKernel: ResizableBufferSpec;
    picture: ResizableBufferSpec;
    detail: ResizableBufferSpec;
    work: ResizableBufferSpec;
    held: ResizableBufferSpec;
    channels: ResizableBufferSpec;
    drawn: UniformBufferSpec;
    stretches: ResizableBufferSpec;
    measured: ResizableBufferSpec;
    codes: ResizableBufferSpec;
    bins: ResizableBufferSpec;
    rowSums: ResizableBufferSpec;
    totals: StorageBufferSpec;
    tables: StorageBufferSpec;
    histogram: StorageBufferSpec;
    readback: ReadbackBufferSpec;
  }
>;
