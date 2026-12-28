import type { FieldModelTuning } from '../@types/FieldModelTuning';
import { describeGalaxy } from '../../../../../services/engine/galaxyGenerator/shared/describeGalaxy';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../data/milkyWay/milkyWayGalaxyParams';
import { normalizeGenerationSeed } from '../../../../../utils/galaxy/normalizeGenerationSeed';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../mixture/data/defaultGalaxyFieldTuning.constants';
import { withoutDustCloud } from '../dust/utils/withoutDustCloud';
import { FIELD_CALIBRATION } from '../data/fieldCalibration';

const SHARED = {
  geometry: describeGalaxy(MILKY_WAY_GALAXY_PARAMS),
  seed: normalizeGenerationSeed(MILKY_WAY_GALAXY_PARAMS.shared.seed),
  extras: Object.freeze([]),
  render: FIELD_CALIBRATION.render,
};
const WITH_DUST = { ...SHARED, field: DEFAULT_GALAXY_FIELD_TUNING };
const WITHOUT_DUST = { ...SHARED, field: withoutDustCloud(DEFAULT_GALAXY_FIELD_TUNING) };

/**
 * The app's field tuning. Its sections are built once per dust setting, so the model's sync and its
 * asset request read an unchanged frame as unchanged. The geometry is the sprites' galaxy, so one
 * model matrix places both. `render` is the calibration row as it stands.
 */
export function milkyWayFieldTuningFor(dust: boolean, exposure: number): FieldModelTuning {
  return { ...(dust ? WITH_DUST : WITHOUT_DUST), exposure };
}
