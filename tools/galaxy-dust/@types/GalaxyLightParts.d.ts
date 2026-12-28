import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';

/** The parts of a galaxy that carry light. */
export type GalaxyLightParts = Pick<Galaxy, 'disc' | 'bulge' | 'bar' | 'halo' | 'maps'>;
