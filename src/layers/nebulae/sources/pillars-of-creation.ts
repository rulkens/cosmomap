import type { NebulaVolumeSourceEntry } from '../../../@types/data/volume/NebulaVolumeSourceEntry';
import look from '../../../../data/nebulae/pillars-of-creation/look.json';

// The Eagle Nebula's columns, baked from Webb's NIRCam image (weic2216b).
export const PILLARS_OF_CREATION_ENTRY = {
  type: 'nebulaVolume',
  id: 'pillars-of-creation',
  label: 'Pillars of Creation',
  allSky: false,
  bearsLabel: false, // the structure row of the same name carries the label and the ring
  bearsMarker: false,
  binBaseName: 'pillars-of-creation',
  place: 'pillars-of-creation',
  look,
} as const satisfies NebulaVolumeSourceEntry;
