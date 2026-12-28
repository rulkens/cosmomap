import type { PatchGenerator } from '../../dustPatches/@types/PatchGenerator';
import type { FieldModelRow } from './FieldModelRow';
import type { MapHostTuning } from './MapHostTuning';
import type { MapState } from '../../mapModel/@types/MapState';

/** Everything Map brings to a host. */
export type MapPart = {
  readonly row: FieldModelRow<MapHostTuning>;
  readonly state: MapState;
  readonly patches: PatchGenerator;
};
