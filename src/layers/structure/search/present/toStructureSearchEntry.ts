import { CATEGORY_DISPLAY_INFO } from '../../../../data/structure/categoryDisplayInfo';
import { structureShotUrl } from '../../../../utils/structure/structureShotUrl';
import type { LayerSearchEntry } from '../../../../@types/engine/layer/LayerSearchEntry';
import type { StructureInfo } from '../../../../@types/data/structure/StructureInfo';

export function toStructureSearchEntry(structure: StructureInfo): LayerSearchEntry {
  const { id, name, category, featured, description } = structure;
  // Only clusters carry an Abell designation; it is a second name, so 'A1656' finds Coma.
  const abell = structure.category === 'galaxy-cluster' ? structure.abell : undefined;
  return {
    id,
    names: abell !== undefined && abell !== null && abell !== name ? [name, abell] : [name],
    class: featured ? 'primary' : 'catalog',
    chip: CATEGORY_DISPLAY_INFO[category].shortLabel,
    description,
    // Only the curated anchors have a captured shot on disk.
    thumbnailUrl: featured ? structureShotUrl(id) : undefined,
  };
}
