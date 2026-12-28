import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { drawFullscreen } from '../../../../../services/gpu/resources/drawFullscreen';
import { textureView } from '../../../../../services/gpu/resources/textureView';
import { lightMapOf } from '../utils/lightMapOf';
import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import type { FieldDustLayer } from '../@types/FieldDustLayer';
import { DUST_SHARPEN_LAYOUT } from '../layouts/dustSharpenLayout';

/** The field target into HDR with the column and light maps' detail; the layer's uniforms are already written. */
export const drawFieldDustSharpen: DrawFn<
  MapDrawDef,
  [field: Resourced<GalaxyFieldDef>, layer: FieldDustLayer, fieldView: GPUTextureView]
> = (pass, map, field, { column, shape }, fieldView) => {
  const { device, resources } = map;
  drawFullscreen(
    pass,
    map.pipelines.dustSharpen,
    bindGroup(device, DUST_SHARPEN_LAYOUT, {
      uniforms: field.resources.fieldUniforms,
      layer: resources.dustLayerUniforms,
      columnTex: column,
      columnSmp: resources.dustColumnSampler,
      shapeTex: textureView(shape, { dimension: '2d-array' }),
      fieldTex: fieldView,
      fieldSmp: field.resources.dustMapSampler,
      light: resources.lightMapUniforms,
      lightTex: textureView(lightMapOf(device, resources.lightMap), {
        dimension: '2d-array',
      }),
      central: resources.centralLightUniforms,
      blockTex: textureView(resources.starBlockTexture, { dimension: '3d' }),
      blockSmp: resources.starBlockSampler,
      clumpColumnTex: textureView(resources.youngClumpColumnTexture, { dimension: '3d' }),
      clumpSmp: resources.youngClumpSampler,
    }),
  );
};
