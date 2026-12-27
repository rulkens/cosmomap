import type { CentrePartName } from '../../../src/layers/milkyWay/@types/galaxy/structure/CentrePartName';
import type { GalaxyOutline } from '../../../src/@types/galaxy/GalaxyOutline';
import { centreParts } from '../../../src/utils/galaxy/structure/centreParts';

/** Which part `outline`, one of the centre's, is named by its shape. */
export function centrePartName(
  centre: readonly GalaxyOutline[],
  outline: GalaxyOutline,
): CentrePartName {
  return centreParts(centre).bar === outline ? 'bar' : 'bulge';
}
