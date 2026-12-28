/**
 * The Layer's settings tuple — ONE authority, two readers: `layer.ts` and
 * `appSettingsSlices`, which folds it in from HERE for the circular-alias
 * reason `galaxyCatalogLayerSettings`'s header spells out.
 */

import { milkyWayStructuresSlice } from './milkyWayStructures/slice';
import { cosmicStructuresSlice } from './cosmicStructures/slice';

export const structureLayerSettings = [cosmicStructuresSlice, milkyWayStructuresSlice] as const;
