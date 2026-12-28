import type { JobFn } from '../../../../../@types/rendering/JobFn';
import { writeUniformBuffer } from '../../../../../utils/gpu/writeUniformBuffer';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import { CENTRAL_GAUSSIAN_COUNT } from '../../lightGuide/data/centralGaussianCount.constants';
import type { GalaxyLightMap } from '../../lightGuide/@types/GalaxyLightMap';
import { CENTRAL_LIGHT_UNIFORMS } from '../uniforms/centralLightUniforms';
import { LIGHT_MAP_UNIFORMS } from '../uniforms/lightMapUniforms';
import { releaseResources } from '../../../../../services/gpu/resources/releaseResources';
import { lightMapOf } from '../utils/lightMapOf';

/** A new galaxy's light map into Map's texture, every mip. */
export const writeLightMap: JobFn<MapDrawDef, [map: GalaxyLightMap], void> = async (
  { device, resources },
  { size, mips, uniforms, central, dustHeight },
) => {
  writeUniformBuffer(device, resources.lightMapUniforms, LIGHT_MAP_UNIFORMS, uniforms);
  const empty = {
    center: [0, 0, 0] as const,
    cosAngle: 1,
    inverseSigma: [1, 1, 1] as const,
    sinAngle: 0,
    emission: [0, 0, 0] as const,
  };
  writeUniformBuffer(device, resources.centralLightUniforms, CENTRAL_LIGHT_UNIFORMS, {
    gaussians: Array.from({ length: CENTRAL_GAUSSIAN_COUNT }, (_, i) => central[i] ?? empty),
    count: central.length,
    dustHeight,
  });
  if (lightMapOf(device, resources.lightMap, size).width !== size)
    releaseResources(resources.lightMap, 'current');
  const texture = lightMapOf(device, resources.lightMap, size);
  mips.forEach((texels, mipLevel) => {
    const side = size >> mipLevel;
    device.queue.writeTexture(
      { texture, mipLevel },
      texels as GPUAllowSharedBufferSource,
      { bytesPerRow: side * 4, rowsPerImage: side },
      [side, side, 3],
    );
  });
};
