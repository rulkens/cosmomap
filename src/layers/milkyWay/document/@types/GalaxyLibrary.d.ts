import type { GalaxyDonor } from '../../field/guideDonor/@types/GalaxyDonor';
import type { GalaxyLightGuide } from '../../field/lightGuide/@types/GalaxyLightGuide';

/** The measured galaxies an invented one borrows from. */
export type GalaxyLibrary = {
  readonly donors: readonly GalaxyDonor[];
  readonly irregulars: readonly GalaxyLightGuide[];
};
