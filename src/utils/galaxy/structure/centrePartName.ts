import type { CentrePartName } from '../../../@types/galaxy/CentrePartName';
import type { GalaxyOutline } from '../../../@types/galaxy/GalaxyOutline';
import { centreParts } from './centreParts';

/** Which part `outline`, one of the centre's, is named by its shape. */
export function centrePartName(
  centre: readonly GalaxyOutline[],
  outline: GalaxyOutline,
): CentrePartName {
  return centreParts(centre).bar === outline ? 'bar' : 'bulge';
}
