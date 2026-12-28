import { createSelector } from '@reduxjs/toolkit';

import { selectSettings } from '../../../../state/settings/selectSettings';
import type { GalaxyModelName } from '../../models/@types/GalaxyModelName';
import type { MilkyWayRenderer } from '../../@types/MilkyWayRenderer';
import type { MilkyWaySettings } from '../../@types/MilkyWaySettings';

/** The one root hop for this slice, spelled `selectRoute` in every slice. */
export const selectRoute = createSelector(
  [selectSettings],
  (settings): MilkyWaySettings => settings.milkyWay,
);

/** The whole cluster, under the slice's own name. */
export const selectMilkyWay = selectRoute;

const MODEL_BY_RENDERER: Readonly<Record<MilkyWayRenderer, GalaxyModelName>> = {
  v1: 'sprites',
  v2: 'field',
};

export function selectGalaxyModelName(settings: MilkyWaySettings): GalaxyModelName {
  return MODEL_BY_RENDERER[settings.renderer];
}
