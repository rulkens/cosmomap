import type { FieldHostTuning } from '../@types/FieldHostTuning';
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
    geometry: describeGalaxy(MILKY_WAY_GALAXY_PARAMS),
    seed: normalizeGenerationSeed(MILKY_WAY_GALAXY_PARAMS.shared.seed),
    extras: Object.freeze([]),
    // The shipped galaxy splats its dust.
    model: 'field',
    field: DEFAULT_GALAXY_FIELD_TUNING,
    render: FIELD_CALIBRATION.render,
  };
}

/**
 * The app's field tuning, one value per dust setting and colour strength, held until the
 * strength moves so the host's identity keys see an unchanged frame as unchanged. The film
 * look's colour strength goes over the render lanes for Map only: Field is frozen. A dev
 * document replaces the shipped galaxy.
 */
export function milkyWayFieldHostTuningFor(
  document: GalaxyDocument | null = null,
): (dust: boolean, colourStrength?: number) => FieldHostTuning {
  const base = document
    ? fieldHostTuningOfDocument(document.galaxy, document.look)
    : shippedTuning();
  const { galaxy } = base;
  // Map's dust is the galaxy's own column, not a cloud count.
  const off = {
    field: withoutDustCloud(base.field),
    galaxy: galaxy && { ...galaxy, dust: { ...galaxy.dust, meanAv: 0 } },
  };
  const built = (colourStrength: number) => {
    const withDust = { ...base, render: { ...base.render, colourStrength } };
    return { colourStrength, withDust, withoutDust: { ...withDust, ...off } };
  };
  let held = built(base.render.colourStrength);
  // No strength means "as held": the model request reads only the mixture, which no colour moves.
  return (dust, colourStrength = held.colourStrength) => {
    if (base.model === 'map' && colourStrength !== held.colourStrength) {
      held = built(colourStrength);
    }
    return dust ? held.withDust : held.withoutDust;
  };
}
