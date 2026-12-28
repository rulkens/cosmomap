import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { drawFullscreen } from '../../../../../services/gpu/resources/drawFullscreen';
import { textureView } from '../../../../../services/gpu/resources/textureView';
import { lightMapOf } from '../utils/lightMapOf';
import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import type { FieldFrameTextures } from '../@types/FieldFrameTextures';
import { LIGHT_MAP_LAYER_LAYOUT } from '../layouts/lightMapLayerLayout';

/** The central galaxy's smooth light over the field target, dimmed by the dust in front. */
export const drawLightMapLayer: DrawFn<
  MapDrawDef,
  [field: Resourced<GalaxyFieldDef>, textures: FieldFrameTextures]
> = (pass, map, field, textures) => {
  const { device, resources } = map;
  drawFullscreen(
    pass,
    map.pipelines.lightMapLayer,
    bindGroup(device, LIGHT_MAP_LAYER_LAYOUT, {
      uniforms: field.resources.fieldUniforms,
      light: resources.lightMapUniforms,
      central: resources.centralLightUniforms,
      lightTex: textureView(lightMapOf(device, resources.lightMap), {
        dimension: '2d-array',
      }),
      lightSmp: resources.lightMapSampler,
      dustTransmitSmp: field.resources.dustMapSampler,
      dustTransmitTex: textures.dustTransmit,
      dustMapTex: textures.dustMap,
    }),
  );
};
