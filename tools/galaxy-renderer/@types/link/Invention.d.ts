import type { GalaxyModelName } from '../../../../src/layers/milkyWay/@types/GalaxyModelName';
import type { GalaxyDraw } from '../../../../src/layers/milkyWay/document/@types/GalaxyDraw';

/** What an invented galaxy is made from again: a link carries it where no file exists. */
export type Invention = {
  readonly hubbleType: string;
  readonly seed: number;
  readonly draw: GalaxyDraw;
  readonly model?: GalaxyModelName;
  /** Field and Sprites: every knob drawn from the seed, not the type's own values. */
  readonly random?: true;
};
