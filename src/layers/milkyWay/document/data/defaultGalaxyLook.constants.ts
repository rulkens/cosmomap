import { MILKY_WAY_GALAXY_PARAMS } from '../../../../data/milkyWay/milkyWayGalaxyParams';
import { MILKY_WAY_CLOUD_TUNING_DEFAULTS } from '../../../../services/engine/galaxyGenerator/v1/milkyWayCalibration';
import { FIELD_CALIBRATION } from '../../field/data/fieldCalibration';
import { MAP_CALIBRATION } from '../../field/mapModel/data/mapCalibration.constants';
import { LIGHT_MAP_SIZE } from '../../field/lightGuide/data/lightMap.constants';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../field/mixture/utils/galaxyFieldMixture';
import type { GalaxyLook } from '../@types/look/GalaxyLook';
import { DEFAULT_SPIRAL_RECIPE } from './defaultSpiralRecipe.constants';

const { divisors, render, exposure } = FIELD_CALIBRATION;
const { disc, arms, dust, hii, ismMap, ismMapFluid } = DEFAULT_GALAXY_FIELD_TUNING;

/** The look written into a new document. The parser fills only `map.stars` from it. */
export const DEFAULT_GALAXY_LOOK: GalaxyLook = {
  model: 'map',
  recipe: {
    arms: DEFAULT_SPIRAL_RECIPE,
    bulgeFalloff: 0.5,
    irregularity: 0.6,
    youngStars: 0.5,
    metallicity: 0.56,
    scaleLength: MILKY_WAY_GALAXY_PARAMS.shared.diskScaleLenFrac!,
  },
  map: {
    dustContrast: 1,
    dustDetail: 1,
    network: true,
    sharpen: true,
    quality: {
      light: divisors.field,
      dust: divisors.dustMap,
      glow: divisors.shells,
      nearClouds: true,
      cloudShapeSize: MAP_CALIBRATION.dustShapeSize,
      nearWindowSize: MAP_CALIBRATION.dustWindowSize,
      lightMapSize: LIGHT_MAP_SIZE,
    },
    stars: { size: 2.2, brightness: 1 },
  },
  field: {
    tuning: { disc, arms, dust, hii, ismMap, ismMapFluid },
    exposure,
    quality: {
      fieldDivisor: divisors.field,
      dustDivisor: divisors.dustMap,
      extrasDivisor: divisors.extras,
      shellsDivisor: divisors.shells,
      youngDivisor: divisors.young,
      digDivisor: divisors.dig,
      hiiNearFadeStart: render.hiiNearFadeStart,
      hiiNearFadeEnd: render.hiiNearFadeEnd,
      starGrainFeatureScaleNear: render.starGrainFeatureScaleNear,
      starGrainFeatureScaleFar: render.starGrainFeatureScaleFar,
      starGrainWarpAmp: render.starGrainWarpAmp,
      cutFloor: render.cutFloor,
      youngDiscFadeGone: render.youngDiscFadeGone,
      youngDiscFadeFull: render.youngDiscFadeFull,
    },
  },
  sprites: {
    legacy: {
      ...(MILKY_WAY_GALAXY_PARAMS.legacy as Required<
        NonNullable<typeof MILKY_WAY_GALAXY_PARAMS.legacy>
      >),
      // The generator's own fallbacks (`generationUniformValues`).
      dustRing: 0.72,
      dustRingWidth: 0.12,
      dustRingStrength: 0,
      globularSize: 1,
      globularBright: 0.6,
    },
    cloud: {
      sizeScale: MILKY_WAY_CLOUD_TUNING_DEFAULTS.starSizeScale,
      starIntensity: MILKY_WAY_CLOUD_TUNING_DEFAULTS.exposure,
      starPxMin: MILKY_WAY_CLOUD_TUNING_DEFAULTS.starPxMin,
      starPxMax: MILKY_WAY_CLOUD_TUNING_DEFAULTS.starPxMax,
      softness: MILKY_WAY_CLOUD_TUNING_DEFAULTS.softness,
      aggregateDivisor: MILKY_WAY_CLOUD_TUNING_DEFAULTS.aggregateDivisor,
      lodApparent: MILKY_WAY_CLOUD_TUNING_DEFAULTS.lodApparent,
    },
    dustEnabled: false,
  },
};
