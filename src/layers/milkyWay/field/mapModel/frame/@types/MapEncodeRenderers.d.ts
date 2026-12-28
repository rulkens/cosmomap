import type { Ready } from '../../../../../../@types/rendering/Ready';
import type { GalaxyFieldDef } from '../../../@types/GalaxyFieldDef';
import type { IsmMapDef } from '../../../ismMap/@types/IsmMapDef';
import type { MapViewRenderers } from './MapViewRenderers';

/** The compiled renderers a view of Map encodes and composites with. */
export type MapEncodeRenderers = {
  readonly field: Ready<GalaxyFieldDef>;
  readonly ism: Ready<IsmMapDef>;
  readonly map: MapViewRenderers;
};
