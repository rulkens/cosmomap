import type { GalaxyBar } from './GalaxyBar';
import type { GalaxyBulge } from './GalaxyBulge';
import type { GalaxyDisc } from './GalaxyDisc';
import type { GalaxyDust } from './GalaxyDust';
import type { GalaxyHalo } from './GalaxyHalo';
import type { GalaxyMaps } from './GalaxyMaps';

/** Every value of a `Galaxy` that has a source. */
export type GalaxyValueName =
  | 'hubbleType'
  | 'radiusKpc'
  | 'arms'
  | `disc.${Extract<keyof GalaxyDisc, string>}`
  | `bulge.${Extract<keyof GalaxyBulge, string>}`
  | `bar.${Extract<keyof GalaxyBar, string>}`
  | `halo.${Extract<keyof GalaxyHalo, string>}`
  | `dust.${Extract<keyof GalaxyDust, string>}`
  | `maps.${Exclude<Extract<keyof GalaxyMaps, string>, 'file'>}`;
