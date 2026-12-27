import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { countChanges } from '../../data/countChanges';
import { valueOfGalaxy } from './valueOfGalaxy';

/** The values of `now` that are not the loaded galaxy's: what a reset puts back and a link carries. */
export function changedValues(loaded: Galaxy, now: Galaxy): GalaxyValueName[] {
  return galaxyValueNames(now).filter(
    (name) => countChanges(valueOfGalaxy(now, name), valueOfGalaxy(loaded, name)) > 0,
  );
}
