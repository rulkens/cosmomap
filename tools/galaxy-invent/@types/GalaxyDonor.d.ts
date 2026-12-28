import type { GalaxyBarGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyBarGuide';
import type { GalaxyBulgeGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyBulgeGuide';

/** What an invented spiral takes from a measured one: its centre and its amount of dust. */
export type GalaxyDonor = {
  readonly id: string;
  readonly barred: boolean;
  /** Share of the disc its dust image measured: how often it is drawn. */
  readonly coverage: number;
  /** Mean face-on dust A_V, mag, measured on its photo. */
  readonly dustAv: number;
  readonly bulge?: Pick<GalaxyBulgeGuide, 'share' | 'shells'>;
  readonly bar?: Pick<GalaxyBarGuide, 'share' | 'angle' | 'gr'>;
};
