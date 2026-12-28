import { createRenderer } from '../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../services/gpu/rendererDef';
import { keyed } from '../../../../services/gpu/resources/keyed';
import { textureSpec } from '../../../../services/gpu/resources/textureSpec';
import { uniformBuffer } from '../../../../services/gpu/resources/uniformBuffer';
import type { MapDrawRenderer } from '../mapModel/frame/@types/MapDrawRenderer';
import { STAR_BLOCK_SIDE, STAR_BLOCK_SLOPES } from '../data/starBlock.constants';
import { dustLayerPipeline } from './pipelines/dustLayerPipeline';
import { dustSharpenPipeline } from './pipelines/dustSharpenPipeline';
import { fieldSplatPipeline } from './pipelines/fieldSplatPipeline';
import { hiiErosionPipeline } from './pipelines/hiiErosionPipeline';
import { lightMapLayerPipeline } from './pipelines/lightMapLayerPipeline';
import { starPointsPipeline } from './pipelines/starPointsPipeline';
import { DUST_COLUMN_SAMPLER } from './samplers/dustColumnSampler';
import { DUST_WINDOW_SAMPLER } from './samplers/dustWindowSampler';
import { LIGHT_MAP_SAMPLER } from './samplers/lightMapSampler';
import { STAR_BLOCK_SAMPLER } from './samplers/starBlockSampler';
import { YOUNG_CLUMP_SAMPLER } from './samplers/youngClumpSampler';
import { lightMapDescriptor } from './textures/lightMapDescriptor';
import { YOUNG_CLUMP_COLUMN_TEXTURE } from './textures/youngClumpColumnTexture';
import { YOUNG_CLUMP_FIELD_TEXTURE } from './textures/youngClumpFieldTexture';
import { CENTRAL_LIGHT_UNIFORMS } from './uniforms/centralLightUniforms';
import { DUST_LAYER_UNIFORMS } from './uniforms/dustLayerUniforms';
import { LIGHT_MAP_UNIFORMS } from './uniforms/lightMapUniforms';
import { STAR_POINTS_UNIFORMS } from './uniforms/starPointsUniforms';

/**
 * mapDrawRenderer: what only Map draws over the field's targets: its dust layer, its light map,
 * the sharpened composite, the single stars, and the splats with Map's lanes on.
 */
export function createMapDrawRenderer(
  device: GPUDevice,
  formats: { readonly hdrFormat: GPUTextureFormat; readonly dustMapFormat: GPUTextureFormat },
): MapDrawRenderer {
  const { hdrFormat, dustMapFormat } = formats;
  return createRenderer(
    device,
    rendererDef({
      label: 'mapDraw',
      pipelines: {
        fieldSplat: fieldSplatPipeline({ hdrFormat, mapLanes: true }),
        hiiErosion: hiiErosionPipeline({ hdrFormat, mapLanes: true }),
        lightMapLayer: lightMapLayerPipeline(hdrFormat),
        dustLayer: dustLayerPipeline(dustMapFormat),
        dustSharpen: dustSharpenPipeline(hdrFormat),
        starPoints: starPointsPipeline(hdrFormat),
      },
      resources: {
        dustLayerUniforms: uniformBuffer(DUST_LAYER_UNIFORMS.size),
        dustColumnSampler: DUST_COLUMN_SAMPLER,
        dustWindowSampler: DUST_WINDOW_SAMPLER,
        // Keyed for its size, which a galaxy's look states: one key, remade when the size moves.
        lightMap: keyed((_key: string, size: number) => ({
          texture: textureSpec(lightMapDescriptor(size)),
        })),
        lightMapUniforms: uniformBuffer(LIGHT_MAP_UNIFORMS.size),
        centralLightUniforms: uniformBuffer(CENTRAL_LIGHT_UNIFORMS.size),
        lightMapSampler: LIGHT_MAP_SAMPLER,
        starBlockTexture: textureSpec({
          size: [STAR_BLOCK_SIDE, STAR_BLOCK_SIDE, STAR_BLOCK_SLOPES ** 2],
          dimension: '3d',
          format: 'rg8snorm',
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        }),
        starBlockSampler: STAR_BLOCK_SAMPLER,
        youngClumpFieldTexture: YOUNG_CLUMP_FIELD_TEXTURE,
        youngClumpColumnTexture: YOUNG_CLUMP_COLUMN_TEXTURE,
        youngClumpSampler: YOUNG_CLUMP_SAMPLER,
        starPointsUniforms: uniformBuffer(STAR_POINTS_UNIFORMS.size),
        starGlowUniforms: uniformBuffer(STAR_POINTS_UNIFORMS.size),
      },
    }),
  );
}
