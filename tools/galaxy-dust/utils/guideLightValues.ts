import { discValuesOfGuide } from '../../../src/layers/milkyWay/document/utils/invent/discValuesOfGuide';
import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import { galaxyMapOfCodes } from '../../../src/utils/galaxy/galaxyMapOfCodes';

/** A light guide's maps and disc values, under the names `photoLight.json` stores them by. */
export function guideLightValues(guide: GalaxyLightGuide) {
  const grid = { kind: 'polar', columns: guide.az, rings: guide.rings, rMin: guide.rMin } as const;
  const { youngShare, gr } = discValuesOfGuide(guide);
  return {
    'maps.old': galaxyMapOfCodes(guide.old, grid),
    'maps.young': galaxyMapOfCodes(guide.young, grid),
    'maps.colour': galaxyMapOfCodes(guide.colour!, grid),
    'disc.youngShare': youngShare,
    'disc.gr': gr,
  };
}
