import type { FieldHostTuning } from '../@types/FieldHostTuning';
import type { GalaxyHostTuning } from '../@types/GalaxyHostTuning';
import type { GalaxyDocument } from '../../../document/@types/GalaxyDocument';
import { fieldHostTuningOfDocument } from '../../../document/utils/fieldHostTuningOfDocument';
import { describeGalaxy } from '../../../../../services/engine/galaxyGenerator/shared/describeGalaxy';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../data/milkyWay/milkyWayGalaxyParams';
import { normalizeGenerationSeed } from '../../../../../utils/galaxy/normalizeGenerationSeed';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../mixture/utils/galaxyFieldMixture';
import { withoutDustCloud } from '../../dust/utils/withoutDustCloud';
import { FIELD_CALIBRATION } from '../../data/fieldCalibration';

/** The shipped galaxy, on v1's geometry so the cloud's model matrix places the field too. */
function shippedTuning(): FieldHostTuning {
  return {
    model: 'field',
    geometry: describeGalaxy(MILKY_WAY_GALAXY_PARAMS),
    seed: normalizeGenerationSeed(MILKY_WAY_GALAXY_PARAMS.shared.seed),
    extras: Object.freeze([]),
    field: DEFAULT_GALAXY_FIELD_TUNING,
    render: FIELD_CALIBRATION.render,
  };
}

/**
 * The app's field tuning, one value per dust setting and, for Map, colour strength, held until
 * either moves so the host's identity keys see an unchanged frame as unchanged. A dev document
 * replaces the shipped galaxy; Field ignores the film's colour strength: it is frozen.
 */
export function milkyWayFieldHostTuningFor(
  document: GalaxyDocument | null = null,
): (dust: boolean, colourStrength?: number) => GalaxyHostTuning {
  const base = document
    ? fieldHostTuningOfDocument(document.galaxy, document.look)
    : shippedTuning();
  if (base.model === 'field') {
    const withoutDust = { ...base, field: withoutDustCloud(base.field) };
    return (dust) => (dust ? base : withoutDust);
  }
  // Map's dust is the galaxy's own column, not a cloud count.
  const { galaxy } = base;
  const bare = { ...galaxy, dust: { ...galaxy.dust, meanAv: 0 } };
  const built = (colourStrength: number) => {
    const withDust = { ...base, render: { ...base.render, colourStrength } };
    return { colourStrength, withDust, withoutDust: { ...withDust, galaxy: bare } };
  };
  let held = built(base.render.colourStrength);
  // No strength means "as held": the model request reads no colour.
  return (dust, colourStrength = held.colourStrength) => {
    if (colourStrength !== held.colourStrength) held = built(colourStrength);
    return dust ? held.withDust : held.withoutDust;
  };
}
