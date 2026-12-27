import type { Ready } from '../../../../../@types/rendering/Ready';
import type { DustNetDef } from '../../dustNet/@types/DustNetDef';
import type { DustNetWritable } from '../../dustNet/@types/DustNetWritable';
import type { DustColumnDef } from '../../ismMap/@types/DustColumnDef';
import type { IsmMapDef } from '../../ismMap/@types/IsmMapDef';
import type { GalaxyFieldRenderer } from '../../@types/GalaxyFieldRenderer';
import type { MapDrawRenderer } from '../frame/@types/MapDrawRenderer';
import type { MapModel } from './MapModel';
import type { MapModelInput } from './MapModelInput';

/** What a row of `MAP_STAGES` reads. */
export type MapStageContext = {
  readonly device: GPUDevice;
  readonly input: MapModelInput;
  readonly model: MapModel;
  /** Its component buffers take the halo and the knots. */
  readonly field: GalaxyFieldRenderer;
  readonly ism: Ready<IsmMapDef>;
  /** `draw` is the light map upload's target. */
  readonly map: { readonly draw: MapDrawRenderer; readonly column: Ready<DustColumnDef> };
  /** The refined dust column and the renderer that writes it; null until one is built. */
  readonly dust: { readonly net: Ready<DustNetDef>; readonly column: DustNetWritable } | null;
};
