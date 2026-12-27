import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { drawFullscreen } from '../../../../../services/gpu/resources/drawFullscreen';
import { textureView } from '../../../../../services/gpu/resources/textureView';
import { writeUniformBuffer } from '../../../../../utils/gpu/writeUniformBuffer';
import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import type { FieldDustLayer } from '../@types/FieldDustLayer';
import { DUST_LAYER_LAYOUT } from '../layouts/dustLayerLayout';
import { DUST_LAYER_UNIFORMS } from '../uniforms/dustLayerUniforms';

/** The map-read dust layer into the dust map, in place of the cloud splats. */
export const drawFieldDustLayer: DrawFn<
  MapDrawDef,
  [field: Resourced<GalaxyFieldDef>, layer: FieldDustLayer]
> = (pass, map, field, { values, column, shape, window }) => {
  const { device, resources } = map;
  writeUniformBuffer(device, resources.dustLayerUniforms, DUST_LAYER_UNIFORMS, values);
  drawFullscreen(
    pass,
    map.pipelines.dustLayer,
    bindGroup(device, DUST_LAYER_LAYOUT, {
      uniforms: field.resources.fieldUniforms,
      layer: resources.dustLayerUniforms,
      columnTex: column,
      columnSmp: resources.dustColumnSampler,
      shapeTex: textureView(shape, { dimension: '2d-array' }),
      windowTex: textureView(window, {}),
      windowSmp: resources.dustWindowSampler,
    }),
  );
};
