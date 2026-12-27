import type { LayerSearchEntry } from '../../../../@types/engine/layer/LayerSearchEntry';
import type { FamousGalaxyMetaEntry } from '../../../../@types/loading/FamousGalaxyMetaEntry';

export function toFamousSearchEntry(entry: FamousGalaxyMetaEntry): LayerSearchEntry {
  return {
    id: entry.id,
    names: entry.names,
    class: 'primary',
    chip: 'Galaxy',
    description: entry.description,
    thumbnailUrl: `/images/famous/${entry.id}.webp`,
  };
}
