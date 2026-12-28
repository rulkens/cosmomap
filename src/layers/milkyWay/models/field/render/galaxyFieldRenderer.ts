import { storageBuffer } from '../../../../../services/gpu/resources/storageBuffer';
import { createRenderer } from '../../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../../services/gpu/rendererDef';
import { uniformBuffer } from '../../../../../services/gpu/resources/uniformBuffer';
import type { GalaxyFieldRenderer } from '../@types/GalaxyFieldRenderer';
import { FIELD_COMPONENT_FLOATS } from '../../../splats/header/utils/packFieldUniforms';
import { DUST_MAP_SAMPLER } from './samplers/dustMapSampler';
import { FIELD_UNIFORMS } from '../../../splats/render/uniforms/fieldUniforms';
import { dustMapPipeline } from './pipelines/dustMapPipeline';
import { dustPresentPipeline } from '../../../splats/render/pipelines/dustPresentPipeline';
import { dustTransmitPipeline } from '../../../splats/render/pipelines/dustTransmitPipeline';
import { fieldSplatPipeline } from '../../../splats/render/pipelines/fieldSplatPipeline';
import { hiiErosionPipeline } from '../../../splats/render/pipelines/hiiErosionPipeline';
import { hiiExtrasPipeline } from '../../../splats/render/pipelines/hiiExtrasPipeline';
import { hiiYoungPipeline } from '../../../splats/render/pipelines/hiiYoungPipeline';

/**
 * galaxyFieldRenderer: the v2 analytic field's draw as a value. Allocates only the five small
 * header uniforms and two one-record component buffers; the bigger memory lives with the ISM
 * and volume renderers and is filled by jobs when the field first shows.
 */
export function createGalaxyFieldRenderer(
  device: GPUDevice,
  formats: { readonly hdrFormat: GPUTextureFormat; readonly dustMapFormat: GPUTextureFormat },
): GalaxyFieldRenderer {
  const { hdrFormat, dustMapFormat } = formats;
  return createRenderer(
    device,
    rendererDef({
      label: 'galaxyField',
      pipelines: {
        fieldSplat: fieldSplatPipeline(hdrFormat),
        hiiYoung: hiiYoungPipeline(hdrFormat),
        hiiErosion: hiiErosionPipeline(hdrFormat),
        hiiExtras: hiiExtrasPipeline(hdrFormat),
        dustMap: dustMapPipeline(dustMapFormat),
        dustTransmit: dustTransmitPipeline(dustMapFormat),
        dustPresent: dustPresentPipeline(hdrFormat),
      },
      resources: {
        fieldUniforms: uniformBuffer(FIELD_UNIFORMS.size),
        hiiUniforms: uniformBuffer(FIELD_UNIFORMS.size),
        shellsUniforms: uniformBuffer(FIELD_UNIFORMS.size),
        youngUniforms: uniformBuffer(FIELD_UNIFORMS.size),
        digUniforms: uniformBuffer(FIELD_UNIFORMS.size),
        fieldComps: storageBuffer({
          resizable: true,
          initialBytes: FIELD_COMPONENT_FLOATS * 4,
          copySource: true,
        }),
        hiiComps: storageBuffer({
          resizable: true,
          initialBytes: FIELD_COMPONENT_FLOATS * 4,
          copySource: true,
        }),
        dustMapSampler: DUST_MAP_SAMPLER,
      },
    }),
  );
}
