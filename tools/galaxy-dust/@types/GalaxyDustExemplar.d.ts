import type { GalaxyStructure } from './GalaxyStructure';
import type { GalaxyDustGuide } from '../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';

/** A measured galaxy that unmeasured dust is modelled on. */
export type GalaxyDustExemplar = {
  readonly guide: GalaxyDustGuide;
  readonly structure: GalaxyStructure;
};
