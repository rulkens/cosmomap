import type { GalaxyBar } from './GalaxyBar';
import type { GalaxyBulge } from './GalaxyBulge';
import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyDisc } from './GalaxyDisc';
import type { GalaxyDust } from './GalaxyDust';
import type { GalaxyHalo } from './GalaxyHalo';
import type { GalaxyMaps } from './GalaxyMaps';
import type { GalaxySource } from './GalaxySource';
import type { GalaxyValueName } from './GalaxyValueName';

/**
 * What one galaxy is, apart from how it is drawn. Lengths are shares of the outer radius unless a
 * name says otherwise; the model unit is 1 666.7 pc. A part's `light` is its own, 1 = all of the
 * Milky Way's; `gr` is its dust-free mean g-r.
 */
export type Galaxy = {
  readonly id: string;
  readonly name: string;
  readonly hubbleType: string; // shown; no drawing step reads it
  readonly seed: number;
  readonly radiusKpc: number; // the one real size
  readonly disc: GalaxyDisc;
  readonly bulge: GalaxyBulge; // light 0 = none
  readonly bar: GalaxyBar; // light 0 = none
  readonly halo: GalaxyHalo; // light 0 = none
  readonly arms: readonly GalaxyArmCurve[];
  readonly dust: GalaxyDust;
  readonly maps: GalaxyMaps;
  readonly sources: Readonly<Record<GalaxyValueName, GalaxySource>>;
};
