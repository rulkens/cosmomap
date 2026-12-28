import type { CosmicStructureId } from '../../@types/data/structure/CosmicStructureId';
import { SOURCE_ENTRIES } from '../sourceEntries';

/** The Cosmic structure categories in registry order, read from each registry row's `scale`. */
export const COSMIC_STRUCTURE_IDS: readonly CosmicStructureId[] = SOURCE_ENTRIES.flatMap((e) =>
  e.type === 'structure' && e.scale === 'cosmic' ? [e.id as CosmicStructureId] : [],
);
