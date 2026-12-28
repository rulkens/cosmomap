import { createSelector } from '@reduxjs/toolkit';

import { selectSettings } from '../../../../state/settings/selectSettings';
import type { CosmicStructureSettings } from '../../@types/CosmicStructureSettings';

/** The one root hop for this slice, spelled `selectRoute` in every slice. */
export const selectRoute = createSelector(
  [selectSettings],
  (settings): CosmicStructureSettings => settings.cosmicStructures,
);

/** The whole cluster, under the slice's own name. */
export const selectCosmicStructures = selectRoute;

export const selectCosmicStructureItems = createSelector(
  [selectRoute],
  (route: CosmicStructureSettings) => route.items,
);
