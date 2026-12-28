import { DEFAULT_GALAXY_DUST_PARAMS } from '../../dust/data/defaultGalaxyDustParams';
import { DEFAULT_GALAXY_ISM_MAP_FLUID_PARAMS } from '../../ismMap/data/defaultGalaxyIsmMapFluidParams';
import { DEFAULT_GALAXY_ISM_MAP_PARAMS } from '../../ismMap/data/defaultGalaxyIsmMapParams';
import { DEFAULT_GALAXY_STAR_FORMATION_PARAMS } from '../../starFormation/data/defaultGalaxyStarFormationParams';
import type { GalaxyFieldTuning } from '../@types/GalaxyFieldTuning';

/**
 * `buildGalaxyFieldMixture`'s default when no tuning is supplied.
 * `galaxy-renderer`'s control panel is the only other producer of a
 * `GalaxyFieldTuning`, built by patching one section of this object.
 */
export const DEFAULT_GALAXY_FIELD_TUNING: GalaxyFieldTuning = {
  disc: { enabled: true },
  // Hand-calibrated by eye in the galaxy-renderer tool, above the measured
  // Milky Way figures each knob's own docblock quotes (widthScale 1 = Reid+19's
  // maser law, contrast 1.3 = the MW's measured K). The measurements bound what
  // is PHYSICAL, not what the shipped image uses.
  arms: {
    enabled: true,
    widthScale: 1.8,
    contrast: 2.04,
    // Calibration of the value, not of the law (`GalaxyArmTuning.excessScaleRatio`):
    // at 1, contrast flat with radius, the Milky Way preset's ridge chain puts
    // only 5% of its flux beyond r=8 of a 10.5-unit disc — arms that stop
    // before the disc does. Above 1 lifts that; how far is a look call.
    //
    // The default is that look call answered against a measured obstacle rather
    // than by taste alone: `pushWarpedOuterDisc` banks 7.4% of the disc's light
    // into a 0.75-0.98 R_out annulus, so the interarm floor the eye divides by
    // runs 2.2x the exponential the contrast law is written against, and K
    // delivers under half its nominal contrast out there. This buys the reach
    // back from the numerator. Widening that band is the fix treating the cause.
    excessScaleRatio: 2.7,
    blobSharpness: 1,
    cloud: {
      enabled: true,
      // The tier is under active tuning, so it defaults ON at a visible share
      // rather than 0 — a new section whose every slider does nothing until
      // some OTHER slider is raised first reads as broken. This is a deliberate
      // boot-image change, not a neutral default.
      share: 0.8,
      coverage: 6.2,
      // Near the top of the 0..3 range, where the placement sampler's bounded
      // rejection starts giving up: this ships WITH the ~17%-exhausted,
      // ~4%-inward drift `GalaxyArmCloudTuning.radialBias` documents, as the
      // price of pulling the sprites clear of the bulge glare.
      radialBias: 2.9,
      // Independent scattering: the one setting at which `coverage` means
      // literally what it says (`GalaxyArmCloudTuning.coverage`).
      clumpiness: 0,
      sizeScale: 0.65,
      elongation: 3,
    },
    spurs: {
      // On at a modest share out of the box — same "a section whose sliders
      // do nothing until another one moves reads as broken" reasoning
      // `cloud.share` above already states.
      enabled: true,
      share: 0.15,
      spacing: 1,
      pitchRatio: 1.6,
      lengthFrac: 0.75,
      jitter: 0.3,
      sizeScale: 0.7,
      elongation: 2.5,
      // See GalaxyArmSpurTuning.gasWeight's docblock for why 0.5, not 1.
      gasWeight: 0.5,
    },
  },
  dust: DEFAULT_GALAXY_DUST_PARAMS,
  starFormation: DEFAULT_GALAXY_STAR_FORMATION_PARAMS,
  hii: {
    enabled: true,
    // Whole-field master (board item 19) — multiplies shells/dig/youngStars'
    // own gains below rather than doubling as the shells' implicit one.
    brightness: 1,
    shells: {
      enabled: true,
      // 1 = the master alone, same neutral-gain role `youngStars.brightness`
      // plays for its own tier.
      brightness: 1,
      radiusScale: 1,
      // Thin enough that the shell reads as a front rather than a fuzzy ball;
      // the limb brightening is geometric, so this is the one knob that
      // decides how sharp the rim can get.
      shellThickness: 0.25,
      clusterStrength: 0.6,
      // Under 1 so the lit wall sits inside the swept dust rather than on it.
      cavityScale: 0.8,
      // >0 out of the box, same "visible by default, calibration is a FEEL
      // call" reasoning `youngStars.brightness` below already uses — a
      // shell tier whose every texture knob does nothing until raised reads
      // as broken, not neutral.
      texture: 0.5,
      textureScale: 1,
      textureContrast: 1,
    },
    dig: {
      // Mid-range of the observed 30-50% split (docs/research/m74-jwst/
      // 08-realism-notes.md S:B3). A flux-SPLIT knob, not a gain — see
      // `brightness` below.
      fraction: 0.35,
      // 1 = the master alone, same neutral-gain role every tier's own
      // `brightness` plays now.
      brightness: 1,
      // Scaler on the run's own recent-event population (see
      // digVeilBudget.ts's DIG_COMPLEXES_PER_EVENT), not an absolute count —
      // 1 is the neutral default.
      complexes: 1,
      childrenPerComplex: 4,
      armBias: 0.6,
      elongation: 3,
      coherence: 0.7,
      texture: 0.6,
    },
    youngStars: {
      enabled: true,
      // Visual calibration against the M74/NGC 1961 references — not the
      // "1 is calibrated" idiom the other tiers' gains follow:
      // YOUNG_FLUX_REF's eyeballed anchor runs ~15x dim, and folding this
      // into the constant would silently re-scale every stored preset's own
      // brightness. Re-anchor both together or neither.
      brightness: 14.6,
      // Slightly past armCrossSigma, the arm ridge's own measured width.
      width: 1.2,
      // Mostly stars-map-clumped rather than a smooth ribbon — the tracer's
      // whole point is to avoid a uniform-splat look.
      mapDepth: 0.72,
      contrast: 0.9,
      texture: 0.95,
      // ~M74-reference outer-arm dominance (GalaxyYoungStarsTuning's own doc).
      edgeBias: 1.15,
    },
  },
  ismMap: DEFAULT_GALAXY_ISM_MAP_PARAMS,
  ismMapFluid: DEFAULT_GALAXY_ISM_MAP_FLUID_PARAMS,
};
