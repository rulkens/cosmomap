import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { Renderer } from '../../../../../../@types/rendering/Renderer';
import { resourcesFor } from '../../../../../../services/gpu/resources/resourcesFor';
import { textureView } from '../../../../../../services/gpu/resources/textureView';
import { lightMapOf } from '../../../render/utils/lightMapOf';
import type { GalaxyFieldDef } from '../../../@types/GalaxyFieldDef';
import type { MapDrawDef } from '../../../mapModel/frame/@types/MapDrawDef';
import type { MapPreviewSource } from '../../@types/MapPreviewSource';
import type { FieldOverlayDef } from '../../@types/FieldOverlayDef';
import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { MAP_PREVIEW_VERTICES } from '../../data/mapPreviewVertices.constants';
import { MAP_PREVIEW_DUST_LAYOUT } from '../layouts/mapPreviewDustLayout';
import { MAP_PREVIEW_DUST_WHITE_LAYOUT } from '../layouts/mapPreviewDustWhiteLayout';
import { MAP_PREVIEW_LIGHT_LAYOUT } from '../layouts/mapPreviewLightLayout';
import { MAP_PREVIEW_LIGHT_WHITE_LAYOUT } from '../layouts/mapPreviewLightWhiteLayout';

/**
 * One map of the drawn galaxy over the finished canvas, on the warped disc. Reads the
 * field's own textures and uniforms, so call it only after a frame that drew from them.
 * `measure` recomputes the white level, which only a changed map needs.
 */
export const encodeMapPreview: EncodeFn<
  FieldOverlayDef,
  [
    field: Renderer<GalaxyFieldDef>,
    map: Renderer<MapDrawDef>,
    source: MapPreviewSource,
    canvas: GPUTextureView,
    measure: boolean,
  ]
> = (encoder, overlay, field, map, source, canvas, measure) => {
  const { device, pipelines } = overlay;
  const { fieldUniforms } = field.resources;
  const { resources } = map;
  const { level } = resourcesFor(device, overlay.resources.white, source.kind);
  const drawn =
    source.kind === 'dust'
      ? {
          pipeline: pipelines.mapPreviewDust,
          measurer: pipelines.mapPreviewDustWhite,
          draw: () =>
            bindGroup(device, MAP_PREVIEW_DUST_LAYOUT, {
              uniforms: fieldUniforms,
              layer: resources.dustLayerUniforms,
              columnTex: source.column,
              columnSmp: resources.dustColumnSampler,
              white: level,
            }),
          read: () =>
            bindGroup(device, MAP_PREVIEW_DUST_WHITE_LAYOUT, {
              columnTex: source.column,
              whiteOut: level,
            }),
        }
      : {
          pipeline: source.kind === 'young' ? pipelines.mapPreviewYoung : pipelines.mapPreviewLight,
          measurer:
            source.kind === 'young'
              ? pipelines.mapPreviewYoungWhite
              : pipelines.mapPreviewLightWhite,
          draw: () =>
            bindGroup(device, MAP_PREVIEW_LIGHT_LAYOUT, {
              uniforms: fieldUniforms,
              light: resources.lightMapUniforms,
              lightTex: textureView(lightMapOf(device, resources.lightMap), {
                dimension: '2d-array',
              }),
              lightSmp: resources.lightMapSampler,
              white: level,
            }),
          read: () =>
            bindGroup(device, MAP_PREVIEW_LIGHT_WHITE_LAYOUT, {
              light: resources.lightMapUniforms,
              lightTex: textureView(lightMapOf(device, resources.lightMap), {
                dimension: '2d-array',
              }),
              whiteOut: level,
            }),
        };
  if (measure) {
    const compute = encoder.beginComputePass({ label: 'galaxy:mapPreviewWhitePass' });
    compute.setPipeline(drawn.measurer);
    compute.setBindGroup(0, drawn.read());
    compute.dispatchWorkgroups(1);
    compute.end();
  }
  const pass = encoder.beginRenderPass({
    label: 'galaxy:mapPreviewPass',
    colorAttachments: [{ view: canvas, loadOp: 'load', storeOp: 'store' }],
  });
  pass.setPipeline(drawn.pipeline);
  pass.setBindGroup(0, drawn.draw());
  pass.draw(MAP_PREVIEW_VERTICES);
  pass.end();
};
