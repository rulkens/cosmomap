import type { Resourced } from '../../../../../../@types/rendering/Resourced';
import type { DustColumnDef } from '../../@types/DustColumnDef';

/** The camera window's volume; `ensureDustMaps` must have run. */
export function ismDustWindow(column: Resourced<DustColumnDef>): GPUTexture {
  return column.resources.dustWindow.cache.get('window')!.texture;
}
