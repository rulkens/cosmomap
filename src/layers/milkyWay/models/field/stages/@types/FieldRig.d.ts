import type { IsmMapRenderer } from '../../ismMap/@types/IsmMapRenderer';
import type { PlacementRenderer } from '../../placement/@types/PlacementRenderer';
import type { NoiseVolumesRenderer } from '../../../../splats/volumes/@types/NoiseVolumesRenderer';
import type { GalaxyFieldRenderer } from '../../@types/GalaxyFieldRenderer';

/** The field's renderers, made together; the model's sync and encode read them, the workbench too. */
export type FieldRig = {
  readonly field: GalaxyFieldRenderer;
  readonly volumes: NoiseVolumesRenderer;
  readonly ism: IsmMapRenderer;
  readonly placement: PlacementRenderer;
};
