import type { GalaxyParams } from '../../../../../src/@types/galaxy/GalaxyParams';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyLook } from '../../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import { fieldParamsOf } from '../../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import { withoutSpriteDust } from './withoutSpriteDust';

/** What the engine generates the sprites and Field's geometry from. */
export function paramsForEngine(galaxy: Galaxy, look: GalaxyLook): GalaxyParams {
  const params = fieldParamsOf(galaxy, look.recipe, look.sprites.legacy);
  return look.sprites.dustEnabled ? params : withoutSpriteDust(params);
}
