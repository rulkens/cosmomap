import type { GalaxyMaps } from './GalaxyMaps';

/** The maps made for drawn arms, in place of the document's. */
export type GeneratedMaps = Pick<
  GalaxyMaps,
  'dust' | 'old' | 'young' | 'lineLight' | 'colour' | 'regions' | 'edge'
>;
