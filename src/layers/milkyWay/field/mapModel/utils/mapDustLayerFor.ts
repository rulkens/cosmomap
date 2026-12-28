import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { DustColumnDef } from '../../ismMap/@types/DustColumnDef';
import { ismDustColumn } from '../../ismMap/resident/utils/ismDustColumn';
import { ismDustShape } from '../../ismMap/resident/utils/ismDustShape';
import { ismDustWindow } from '../../ismMap/resident/utils/ismDustWindow';
import type { FieldDustLayer } from '../../render/@types/FieldDustLayer';
import type { MapModel } from '../@types/MapModel';
import { mapDustLayerOf } from './mapDustLayerOf';

/** The map-read layer of a model over the textures baked for it. */
export function mapDustLayerFor(
  { dustNumbers }: MapModel,
  column: Resourced<DustColumnDef>,
): FieldDustLayer {
  return mapDustLayerOf(dustNumbers, {
    window: ismDustWindow(column),
    column: ismDustColumn(column),
    shape: ismDustShape(column),
  });
}
