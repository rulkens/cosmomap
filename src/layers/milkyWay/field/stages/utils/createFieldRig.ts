import type { FieldRig } from '../@types/FieldRig';
import { createIsmMapRenderer } from '../../ismMap/render/ismMapRenderer';
import { createPlacementRenderer } from '../../placement/render/placementRenderer';
import { createFieldVolumesRenderer } from '../../volumes/render/fieldVolumesRenderer';
import { createGalaxyFieldRenderer } from '../../render/galaxyFieldRenderer';

/** The field's renderers. Allocates only small buffers and compiles nothing; pipelines compile on the first `ready()` the planner asks. */
export function createFieldRig(
  device: GPUDevice,
  formats: {
    readonly hdrFormat: GPUTextureFormat;
    readonly dustMapFormat: GPUTextureFormat;
  },
): FieldRig {
  return {
    field: createGalaxyFieldRenderer(device, formats),
    volumes: createFieldVolumesRenderer(device),
    ism: createIsmMapRenderer(device),
    placement: createPlacementRenderer(device),
    map: { current: null },
    formats,
  };
}
