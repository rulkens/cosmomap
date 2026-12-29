import type { ComputePipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import type { ResizableBufferSpec } from '../../../../../@types/rendering/resources/ResizableBufferSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { PaintPictureEntry } from './PaintPictureEntry';

/** The painter of drawn arms as data: its passes and the buffers one painting works in. */
export type DrawnArmsDef = RendererDef<
  Record<PaintPictureEntry, ComputePipelineSpec>,
  {
    params: UniformBufferSpec;
    points: ResizableBufferSpec;
    armList: ResizableBufferSpec;
    rings: ResizableBufferSpec;
    sums: ResizableBufferSpec;
    disc: ResizableBufferSpec;
    picture: ResizableBufferSpec;
    rowRings: ResizableBufferSpec;
    means: ResizableBufferSpec;
  }
>;
