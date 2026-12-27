import type { Resourced } from '../../../../../../@types/rendering/Resourced';
import { resourcesFor } from '../../../../../../services/gpu/resources/resourcesFor';
import type { DustColumnDef } from '../../@types/DustColumnDef';

/** The mipped dust column square. Allocated on first ask, so only a field that draws the map-read layer holds it. */
export function ismDustColumn(column: Resourced<DustColumnDef>): GPUTexture {
  return resourcesFor(column.device, column.resources.dustColumn, 'column').texture;
}
