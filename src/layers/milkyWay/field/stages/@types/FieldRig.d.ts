import type { MapRig } from '../../mapModel/frame/@types/MapRig';
import type { FieldOverlayRenderer } from '../../overlay/@types/FieldOverlayRenderer';
import type { IsmMapRenderer } from '../../ismMap/@types/IsmMapRenderer';
import type { PlacementRenderer } from '../../placement/@types/PlacementRenderer';
import type { FieldVolumesRenderer } from '../../volumes/@types/FieldVolumesRenderer';
import type { GalaxyFieldRenderer } from '../../@types/GalaxyFieldRenderer';

/** The field's renderers, made together and handed to the planner, the compute row and the tool. The overlay is the tool's alone, so the app makes none. */
export type FieldRig = {
  readonly field: GalaxyFieldRenderer;
  readonly volumes: FieldVolumesRenderer;
  readonly ism: IsmMapRenderer;
  readonly placement: PlacementRenderer;
  /** Map's renderers, null unless Map is in use (`ensureMapRig` / `releaseMapRig`). */
  readonly map: { current: MapRig | null };
  readonly formats: {
    readonly hdrFormat: GPUTextureFormat;
    readonly dustMapFormat: GPUTextureFormat;
  };
  readonly overlay?: FieldOverlayRenderer;
};
