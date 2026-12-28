import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';
import type { ColumnsSpec } from '../../../../../@types/rendering/resources/ColumnsSpec';
import type { ResizableBufferSpec } from '../../../../../@types/rendering/resources/ResizableBufferSpec';
import type { UniformBufferSpec } from '../../../../../@types/rendering/resources/UniformBufferSpec';
import type { ORBIT_TRAIL_PICK_COLUMNS } from '../data/orbitTrailPickColumns.constants';

/** The orbit-trail pick renderer's definition: the pick ribbon and its own copy of the visual renderer's buffers. */
export type OrbitTrailPickDef = RendererDef<
  { ribbon: RenderPipelineSpec },
  {
    occluders: UniformBufferSpec;
    instances: ResizableBufferSpec;
    columns: ColumnsSpec<typeof ORBIT_TRAIL_PICK_COLUMNS>;
  }
>;
