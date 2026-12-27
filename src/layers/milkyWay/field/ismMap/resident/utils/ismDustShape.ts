import type { Resourced } from '../../../../../../@types/rendering/Resourced';
import type { DustColumnDef } from '../../@types/DustColumnDef';

/** The dust shape volume; `ensureDustMaps` must have run. */
export function ismDustShape(column: Resourced<DustColumnDef>): GPUTexture {
  return column.resources.dustShape.cache.get('shape')!.texture;
}
