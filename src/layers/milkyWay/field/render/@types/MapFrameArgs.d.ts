import type { Ready } from '../../../../../@types/rendering/Ready';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import type { FieldDustLayer } from './FieldDustLayer';

/** What `encodeFieldFrame` takes to draw Map's frame. */
export type MapFrameArgs = {
  readonly draw: Ready<MapDrawDef>;
  readonly dustLayer: FieldDustLayer;
  /** Whether the smooth light comes from the light map. */
  readonly lightMap: boolean;
};
