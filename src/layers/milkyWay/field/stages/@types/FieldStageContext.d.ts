import type { DustColumnDef } from '../../ismMap/@types/DustColumnDef';
import type { MapDrawRenderer } from '../../mapModel/@types/MapDrawRenderer';
import type { Ready } from '../../../../../@types/rendering/Ready';
import type { IsmMapDef } from '../../ismMap/@types/IsmMapDef';
import type { GalaxyFieldMixtureInput } from '../../mixture/@types/GalaxyFieldMixtureInput';
import type { FieldVolumesDef } from '../../volumes/@types/FieldVolumesDef';
import type { PlacementDef } from '../../placement/@types/PlacementDef';
import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { IsmMapFluidRequest } from '../../ismMap/render/@types/IsmMapFluidRequest';
import type { GalaxyFieldModel } from '../../@types/GalaxyFieldModel';
import type { GalaxyFieldRenderer } from '../../@types/GalaxyFieldRenderer';
import type { DustNetDef } from '../../dustNet/@types/DustNetDef';
import type { DustNetWritable } from '../../dustNet/@types/DustNetWritable';

/**
 * What a stage row or a dispatch-input builder reads. The volumes, ISM and
 * placement renderers arrive ready: the runner does not call a row until all three are compiled.
 */
export type FieldStageContext = {
  readonly device: GPUDevice;
  readonly input: GalaxyFieldMixtureInput;
  readonly model: GalaxyFieldModel;
  readonly field: GalaxyFieldRenderer;
  readonly volumes: Ready<FieldVolumesDef>;
  readonly ism: Ready<IsmMapDef>;
  readonly placement: Ready<PlacementDef>;
  /** Map's own renderers, null for Field. `draw` is the upload jobs' target, as `field` is. */
  readonly map: {
    readonly draw: MapDrawRenderer;
    readonly column: Ready<DustColumnDef>;
  } | null;
  /** The refined dust column and the renderer that writes it; null until one is built. */
  readonly dust: { readonly net: Ready<DustNetDef>; readonly column: DustNetWritable } | null;
  /** The fluid rebuild, which outlives the frame the row ran in. */
  readonly ismMap: AssetSlot<null, IsmMapFluidRequest>;
};
