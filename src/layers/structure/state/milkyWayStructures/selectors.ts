import { createSelector } from '@reduxjs/toolkit';

import { selectSettings } from '../../../../state/settings/selectSettings';
import type { MilkyWayStructureSettings } from '../../@types/MilkyWayStructureSettings';

/** The one root hop for this slice, spelled `selectRoute` in every slice. */
export const selectRoute = createSelector(
  [selectSettings],
  (settings): MilkyWayStructureSettings => settings.milkyWayStructures,
);

export const selectMilkyWayStructureItems = createSelector(
  [selectRoute],
  (route: MilkyWayStructureSettings) => route.items,
);
