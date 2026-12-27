import { describeGalaxy } from '../../../../services/engine/galaxyGenerator/shared/describeGalaxy';
import { normalizeGenerationSeed } from '../../../../utils/galaxy/normalizeGenerationSeed';
import type { Galaxy } from '../../@types/galaxy/Galaxy';
import { FIELD_CALIBRATION } from '../../field/data/fieldCalibration';
import type { FieldHostTuning } from '../../field/host/@types/FieldHostTuning';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../field/mixture/utils/galaxyFieldMixture';
import type { GalaxyLook } from '../@types/look/GalaxyLook';
import { fieldParamsOf } from './fieldParamsOf';
import { fieldTuningOf } from './fieldTuningOf';

/**
 * What a field host builds from, for a galaxy and its look: app and workbench call this. Map reads
 * the `Galaxy` itself and the calibrated render; Field reads its own look. A new geometry each
 * call, so hold the result while both inputs hold.
 */
export function fieldHostTuningOfDocument(galaxy: Galaxy, look: GalaxyLook): FieldHostTuning {
  const map = look.model === 'map';
  const { quality } = look.map;
  const calibration = FIELD_CALIBRATION.render;
  const field = fieldTuningOf(look.field);
  return {
    geometry: describeGalaxy(fieldParamsOf(galaxy, look.recipe, look.sprites.legacy)),
    galaxy: map ? galaxy : null,
    mapLook: map ? look.map : null,
    seed: normalizeGenerationSeed(galaxy.seed),
    model: look.model,
    extras: [],
    field: map
      ? {
          ...DEFAULT_GALAXY_FIELD_TUNING,
          dust: { ...DEFAULT_GALAXY_FIELD_TUNING.dust, rV: galaxy.dust.rV },
        }
      : field,
    render: map
      ? {
          ...calibration,
          dustWindow: quality.nearClouds,
          dustShapeSize: quality.cloudShapeSize,
          dustWindowSize: quality.nearWindowSize,
        }
      : { ...calibration, ...look.field.quality },
  };
}
