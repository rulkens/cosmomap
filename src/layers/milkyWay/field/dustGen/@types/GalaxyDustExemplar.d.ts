import type { GalaxyStructure } from '../../structure/@types/GalaxyStructure';
import type { GalaxyDustGuide } from './GalaxyDustGuide';

/** A measured galaxy that unmeasured dust is modelled on. */
export type GalaxyDustExemplar = {
  readonly guide: GalaxyDustGuide;
  readonly structure: GalaxyStructure;
};
