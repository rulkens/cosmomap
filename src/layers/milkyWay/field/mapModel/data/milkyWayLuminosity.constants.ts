import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../data/milkyWay/milkyWayGalaxyParams';
import { describeGalaxy } from '../../../../../services/engine/galaxyGenerator/shared/describeGalaxy';

/** A `Galaxy`'s light is in units of this. */
export const MILKY_WAY_LUMINOSITY = describeGalaxy(MILKY_WAY_GALAXY_PARAMS).luminosity;
