import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import type { MapLook } from '../../../document/@types/look/MapLook';
import type { GalaxyModelName } from '../../../@types/GalaxyModelName';
import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { GalaxyDescription } from '../../../../../@types/galaxy/GalaxyDescription';
import type { GalaxyFieldTuning } from './GalaxyFieldTuning';
import type { GalaxyFieldExtra } from './GalaxyFieldExtra';

/**
 * Everything the mixture/ISM rebuild is a function of. The first three are
 * the galaxy itself; `extras` is the rest of the scene (the component buffers
 * are scene-wide, not per-galaxy — see `fieldPack`); the rest are host
 * render knobs the stage rows consume.
 */
export type GalaxyFieldMixtureInput = {
  readonly geometry: GalaxyDescription | null;
  readonly fieldTuning: GalaxyFieldTuning;
  readonly seed: number;
  readonly extras: readonly GalaxyFieldExtra[];
  readonly sigmaDerivTexels: number;
  readonly sigmaIntegTexels: number;
  readonly orientationViewWanted: boolean;
  readonly model: GalaxyModelName;
  /** The galaxy Map draws, `arms` as wanted; null for Field. */
  readonly galaxy?: Galaxy | null;
  readonly mapLook?: MapLook | null;
  /** Added by the model slot for a galaxy whose light is generated from its arms. */
  readonly generated?: GeneratedMaps | null;
};
