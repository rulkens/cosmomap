import { createSelector } from '@reduxjs/toolkit';

import { selectSettings } from '../../../../state/settings/selectSettings';
import type { PoleAxesSettings } from '../../@types/PoleAxesSettings';

/** The one root hop for this slice, spelled `selectRoute` in every slice. */
export const selectRoute = createSelector(
  [selectSettings],
  (settings): PoleAxesSettings => settings.poleAxes,
);

/** The whole cluster, under the slice's own name. */
export const selectPoleAxes = selectRoute;
