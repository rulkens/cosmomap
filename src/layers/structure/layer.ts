/**
 * The structure Layer: the extended-structure categories of both scales (cosmic
 * on COSMO, Milky Way on NEAR0) — the record store and its bulk catalog, the
 * per-view marker planner, one ring/halo pass and one label source per slab,
 * the ring and label entries, the selection row, the Structures settings
 * section and the InfoCard detail cards.
 */

import ClusterIcon from '../../components/icons/ClusterIcon/ClusterIcon';
import NebulaIcon from '../../components/icons/NebulaIcon/NebulaIcon';
import { defineLayer } from '../../services/engine/layer/defineLayer';
import { COSMO, NEAR0 } from '../../services/engine/frame/slabs';
import { COSMIC_STRUCTURE_IDS } from '../../data/structure/cosmicStructureIds.constants';
import { MILKY_WAY_STRUCTURE_IDS } from '../../data/structure/milkyWayStructureIds.constants';
import { structureLayerSettings } from './state/slices';
import { structureVisibility } from './visibility';
import { STRUCTURE_SOURCE_ROWS } from './sources/structureSourceRows';
import { create } from './create';
import { destroy } from './destroy';
import { structureMarkersPlanner } from './frame';
import { structureAssetRows } from './catalog/load/structureAssetRows';
import { structureMarkersCosmoPass } from './markers/passes/structureMarkersCosmoPass';
import { structureMarkersNearPass } from './markers/passes/structureMarkersNearPass';
import { structureLabelSource } from './markers/present/structureLabelSource';
import { structureSearch } from './search/present/structureSearch';
import { structureSelectionRow } from './selection/structureSelectionRow';
import { structureSelectionKinds } from './selection/kinds';
import MilkyWayStructuresSectionContainer from './controls/ui/MilkyWayStructuresSectionContainer';
import CosmicStructuresSectionContainer from './controls/ui/CosmicStructuresSectionContainer';
import StructureDetailCardContainer from './cards/ui/StructureDetailCardContainer';
import CompactStructureCard from './cards/ui/CompactStructureCard/CompactStructureCard';
import type { StructureFacts } from './@types/StructureFacts';

export const structureLayer = defineLayer({
  name: 'structure',
  settings: structureLayerSettings,
  visibility: structureVisibility,
  sources: STRUCTURE_SOURCE_ROWS,
  facts: { counts: {}, bulk: 'idle' } as StructureFacts,
  create,
  destroy,
  // Wrapped, not passed bare: the row's narrow `Pick` parameter would otherwise
  // become `defineLayer`'s inferred Runtime.
  assets: (runtime) => structureAssetRows(runtime),
  passes: (runtime) => [structureMarkersCosmoPass(runtime), structureMarkersNearPass(runtime)],
  planners: (runtime) => [
    structureMarkersPlanner(runtime, 'cosmicStructure'),
    structureMarkersPlanner(runtime, 'milkyWayStructure'),
  ],
  guides: (runtime) => ({
    screenLabels: [
      structureLabelSource(runtime, COSMO, 'cosmicStructure', COSMIC_STRUCTURE_IDS),
      structureLabelSource(runtime, NEAR0, 'milkyWayStructure', MILKY_WAY_STRUCTURE_IDS),
    ],
  }),
  selection: {
    kinds: structureSelectionKinds,
    rows: (runtime) => [structureSelectionRow(runtime)],
  },
  search: structureSearch,
  ui: [
    {
      slot: 'layerRow',
      content: {
        toggle: 'cosmicStructure',
        title: 'Clusters and voids',
        Icon: ClusterIcon,
        Component: CosmicStructuresSectionContainer,
      },
    },
    {
      slot: 'layerRow',
      content: {
        toggle: 'milkyWayStructure',
        title: 'Clusters and nebulae',
        Icon: NebulaIcon,
        Component: MilkyWayStructuresSectionContainer,
      },
    },
    {
      slot: 'detailCard',
      content: {
        type: 'structure',
        // A store container: the "N galaxies" figure is a live-computed fact,
        // not part of every arm's shared props (store-boundary rule).
        Detail: StructureDetailCardContainer,
        Compact: CompactStructureCard,
      },
    },
  ],
});
