import type { RenderPipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { RendererDef } from '../../../../../../@types/rendering/RendererDef';

/** The tool's two diagnostic overlays: the ISM map and its orientation field. No resources: each draw binds what it reads. */
export type FieldOverlayDef = RendererDef<
  {
    ismMapPresent: RenderPipelineSpec;
    orientationPresent: RenderPipelineSpec;
  },
  Record<never, never>
>;
