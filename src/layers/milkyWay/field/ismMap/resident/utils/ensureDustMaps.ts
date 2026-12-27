import type { Renderer } from '../../../../../../@types/rendering/Renderer';
import { releaseKeyed } from '../../../../../../services/gpu/resources/releaseKeyed';
import { resourcesFor } from '../../../../../../services/gpu/resources/resourcesFor';
import type { FieldHostTuning } from '../../../host/@types/FieldHostTuning';
import type { DustColumnDef } from '../../@types/DustColumnDef';

/**
 * The shape volume and camera window at the render settings' sizes; each texture's width is the
 * one record of its size. Another size destroys the old textures, so call before the field's
 * stage rows, which rebake on the new ones.
 */
export function ensureDustMaps(
  column: Renderer<DustColumnDef>,
  {
    dustShapeSize,
    dustWindowSize,
  }: Pick<FieldHostTuning['render'], 'dustShapeSize' | 'dustWindowSize'>,
): void {
  const { device, resources } = column;
  if (resources.dustShape.cache.get('shape')?.texture.width !== dustShapeSize) {
    releaseKeyed(resources.dustShape);
    releaseKeyed(resources.dustShapeScratch);
    resourcesFor(device, resources.dustShape, 'shape', dustShapeSize);
  }
  if (resources.dustWindow.cache.get('window')?.texture.width !== dustWindowSize) {
    releaseKeyed(resources.dustWindow);
    resourcesFor(device, resources.dustWindow, 'window', dustWindowSize);
  }
}
