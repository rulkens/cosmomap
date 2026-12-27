import type { Resourced } from '../../../../@types/rendering/Resourced';
import type { FieldModelAsset } from '../@types/FieldModelAsset';
import type { DustColumnDef } from '../ismMap/@types/DustColumnDef';
import { ismDustColumn } from '../ismMap/resident/utils/ismDustColumn';
import { ismDustShape } from '../ismMap/resident/utils/ismDustShape';
import { ismDustWindow } from '../ismMap/resident/utils/ismDustWindow';
import { mapDustLayerOf } from '../mapModel/utils/mapDustLayerOf';
import type { FieldDustLayer } from '../render/@types/FieldDustLayer';

/** The map-read layer of the committed model, or null when its splats draw: Field's model states no numbers and has no `column`. */
export function dustLayerFor(
  { input, model }: FieldModelAsset,
  column: Resourced<DustColumnDef> | null,
): FieldDustLayer | null {
  if (!column || !model.mapDustNumbers) return null;
  return mapDustLayerOf(model.mapDustNumbers, {
    window: ismDustWindow(column),
    column: ismDustColumn(column),
    shape: ismDustShape(column),
  });
}
