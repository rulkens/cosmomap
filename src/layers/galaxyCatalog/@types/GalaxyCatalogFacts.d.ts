/**
 * What the Layer publishes into `state.engine.galaxyCatalog` (Rulings 1, 3, 6,
 * 12) — the famous sidecar, the debug
 * panel's per-source provenance tally, and the InfoCard's structure member count.
 */

import type { GalaxyCatalogId } from './GalaxyCatalogId';
import type { ProvenanceCounts } from '../../../@types/engine/ProvenanceCounts';
import type { FamousGalaxyMetaEntry } from '../../../@types/loading/FamousGalaxyMetaEntry';

export type GalaxyCatalogFacts = {
  readonly famousMeta: readonly FamousGalaxyMetaEntry[];
  readonly provenanceCounts: Partial<Record<GalaxyCatalogId, ProvenanceCounts>>;
  /** null = not countable yet: no visible catalog loaded, or nothing structural selected. */
  readonly structureMemberCount: number | null;
};
