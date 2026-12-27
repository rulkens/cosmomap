import { withoutDustCloud } from '../../field/dust/utils/withoutDustCloud';
import type { GalaxyFieldTuning } from '../../field/mixture/@types/GalaxyFieldTuning';
import { DEFAULT_GALAXY_STAR_FORMATION_PARAMS } from '../../field/starFormation/data/defaultGalaxyStarFormationParams.constants';
import type { FieldLook } from '../@types/look/FieldLook';

/** Field's tuning as the engine takes it: no guide and no donor, and dust off means no clouds. */
export function fieldTuningOf(look: FieldLook): GalaxyFieldTuning {
  const tuning = { ...look.tuning, starFormation: DEFAULT_GALAXY_STAR_FORMATION_PARAMS };
  return tuning.dust.enabled ? tuning : withoutDustCloud(tuning);
}
