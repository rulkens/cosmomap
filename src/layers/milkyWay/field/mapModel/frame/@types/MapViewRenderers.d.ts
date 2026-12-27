import type { Ready } from '../../../../../../@types/rendering/Ready';
import type { MapDrawDef } from './MapDrawDef';
import type { DustColumnDef } from '../../../ismMap/@types/DustColumnDef';

/** What a view of Map encodes with, compiled. */
export type MapViewRenderers = {
  readonly draw: Ready<MapDrawDef>;
  readonly column: Ready<DustColumnDef>;
};
