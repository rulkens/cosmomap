import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import type { Size } from '../../../../../@types/rendering/Size';
import type { MapLook } from '../../../document/@types/look/MapLook';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { textureView } from '../../../../../services/gpu/resources/textureView';
import { writeUniformBuffer } from '../../../../../utils/gpu/writeUniformBuffer';
import { STAR_POINT_COUNT } from '../../data/starPointCount.constants';
import { lightMapOf } from '../utils/lightMapOf';
import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import type { FieldDustLayer } from '../@types/FieldDustLayer';
import { STAR_POINTS_LAYOUT } from '../layouts/starPointsLayout';
import { STAR_POINTS_UNIFORMS } from '../uniforms/starPointsUniforms';

/**
 * Clumps and single stars over the composite, into HDR of `screen` pixels. With `bloomAbove`, their
 * glow instead: the light above that, into a bloom mip.
 */
export const drawFieldStarPoints: DrawFn<
  MapDrawDef,
  [
    field: Resourced<GalaxyFieldDef>,
    layer: FieldDustLayer,
    screen: Size,
    stars: MapLook['stars'],
    bloomAbove?: number,
  ]
> = (pass, map, field, { column, shape }, screen, stars, bloomAbove) => {
  const { device, resources } = map;
  // One buffer a mode: both draws are in one submit.
  const uniforms =
    bloomAbove === undefined ? resources.starPointsUniforms : resources.starGlowUniforms;
  writeUniformBuffer(device, uniforms, STAR_POINTS_UNIFORMS, {
    screen: [screen.width, screen.height],
    size: stars.size,
    brightness: stars.brightness,
    bloomAbove: bloomAbove ?? -1,
  });
  pass.setPipeline(map.pipelines.starPoints);
  pass.setBindGroup(
    0,
    bindGroup(device, STAR_POINTS_LAYOUT, {
      uniforms: field.resources.fieldUniforms,
      layer: resources.dustLayerUniforms,
      columnTex: column,
      columnSmp: resources.dustColumnSampler,
      shapeTex: textureView(shape, { dimension: '2d-array' }),
      light: resources.lightMapUniforms,
      lightTex: textureView(lightMapOf(device, resources.lightMap), {
        dimension: '2d-array',
      }),
      stars: uniforms,
      clumpFieldTex: textureView(resources.youngClumpFieldTexture, { dimension: '3d' }),
      clumpSmp: resources.youngClumpSampler,
    }),
  );
  pass.draw(4, STAR_POINT_COUNT);
};
