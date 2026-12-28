import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { ComputePipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import type { KeyedSpec } from '../../../../../@types/rendering/resources/KeyedSpec';
import type { StorageBufferSpec } from '../../../../../@types/rendering/resources/StorageBufferSpec';
import type { RendererDef } from '../../../../../@types/rendering/RendererDef';

/** The tool's diagnostic draws: the ISM map, its orientation field, and the drawn maps' previews. */
export type FieldOverlayDef = RendererDef<
  {
    ismMapPresent: RenderPipelineSpec;
    orientationPresent: RenderPipelineSpec;
    mapPreviewDust: RenderPipelineSpec;
    mapPreviewDustWhite: ComputePipelineSpec;
    mapPreviewLight: RenderPipelineSpec;
    mapPreviewLightWhite: ComputePipelineSpec;
    mapPreviewYoung: RenderPipelineSpec;
    mapPreviewYoungWhite: ComputePipelineSpec;
  },
  {
    /** A map's white level, one f32, per `MapPreviewSource` kind. */
    white: KeyedSpec<{ level: StorageBufferSpec }>;
  }
>;
