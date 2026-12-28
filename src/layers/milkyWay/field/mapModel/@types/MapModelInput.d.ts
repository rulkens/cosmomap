import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { MapLook } from '../../../document/@types/look/MapLook';

/** Everything Map's model is built from. */
export type MapModelInput = {
  readonly galaxy: Galaxy;
  readonly look: MapLook;
  /** Light generated from the galaxy's arms, added by the slot; null for stored maps. */
  readonly generated: GeneratedMaps | null;
};
