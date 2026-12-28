import type { GalaxyDonor } from './GalaxyDonor';
import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';

/** The measured galaxies an invented one borrows from. */
export type GalaxyLibrary = {
  readonly donors: readonly GalaxyDonor[];
  readonly irregulars: readonly GalaxyLightGuide[];
};
