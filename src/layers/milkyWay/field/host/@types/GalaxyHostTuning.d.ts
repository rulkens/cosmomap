import type { FieldHostTuning } from './FieldHostTuning';
import type { MapHostTuning } from './MapHostTuning';

/** One host's whole tuning, told apart by `model`. */
export type GalaxyHostTuning = FieldHostTuning | MapHostTuning;
