import type { LayerSearchEntry } from '../../../../@types/engine/layer/LayerSearchEntry';
import type { FamousGalaxyMetaEntry } from '../../../../@types/loading/FamousGalaxyMetaEntry';

export function toFamousSearchEntry(entry: FamousGalaxyMetaEntry): LayerSearchEntry {
  const { names, commonName } = entry;
  return {
    id: entry.id,
    // Appended: `names[0]` is the row's title.
    names: commonName && !names.includes(commonName) ? [...names, commonName] : names,
    class: 'primary',
    chip: 'Galaxy',
    description: entry.description,
    thumbnailUrl: `/images/famous/${entry.id}.webp`,
  };
}
