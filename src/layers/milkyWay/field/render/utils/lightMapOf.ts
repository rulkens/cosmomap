import { resourcesFor } from '../../../../../services/gpu/resources/resourcesFor';
import type { Keyed } from '../../../../../@types/rendering/resources/Keyed';
import type { TextureSpec } from '../../../../../@types/rendering/resources/TextureSpec';
import { LIGHT_MAP_SIZE } from '../../lightGuide/data/lightMap.constants';

/** The light map's texture as last written, or an empty one of `size`. */
export function lightMapOf(
  device: GPUDevice,
  lightMap: Keyed<{ texture: TextureSpec }, number>,
  size: number = LIGHT_MAP_SIZE,
): GPUTexture {
  return resourcesFor(device, lightMap, 'current', size).texture;
}
