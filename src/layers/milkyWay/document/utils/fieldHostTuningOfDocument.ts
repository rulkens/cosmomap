import { describeGalaxy } from '../../../../services/engine/galaxyGenerator/shared/describeGalaxy';
import { normalizeGenerationSeed } from '../../../../utils/galaxy/normalizeGenerationSeed';
import type { Galaxy } from '../../@types/galaxy/Galaxy';
import { FIELD_CALIBRATION } from '../../field/data/fieldCalibration';
import type { GalaxyHostTuning } from '../../field/host/@types/GalaxyHostTuning';
import type { GalaxyLook } from '../@types/look/GalaxyLook';
import { fieldParamsOf } from './fieldParamsOf';
import { fieldTuningOf } from './fieldTuningOf';
import { mapHostTuningOfDocument } from './mapHostTuningOfDocument';

/**
 * What a field host builds from, for a galaxy and its look: app and workbench call this. A Sprites
 * look draws as Field. A new geometry each call, so hold the result while both inputs hold.
 */
export function fieldHostTuningOfDocument(galaxy: Galaxy, look: GalaxyLook): GalaxyHostTuning {
  if (look.model === 'map') return mapHostTuningOfDocument(galaxy, look);
  return {
    model: 'field',
    geometry: describeGalaxy(fieldParamsOf(galaxy, look.recipe, look.sprites.legacy)),
    seed: normalizeGenerationSeed(galaxy.seed),
    extras: [],
    field: fieldTuningOf(look.field),
    render: { ...FIELD_CALIBRATION.render, ...look.field.quality },
  };
}
