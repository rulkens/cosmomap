import type { GalaxyFieldTuning } from '../../../field/mixture/@types/GalaxyFieldTuning';
import type { FieldQuality } from './FieldQuality';

export type FieldLook = {
  readonly tuning: Pick<
    GalaxyFieldTuning,
    'disc' | 'arms' | 'dust' | 'hii' | 'ismMap' | 'ismMapFluid'
  >;
  readonly exposure: number;
  readonly quality: FieldQuality;
};
