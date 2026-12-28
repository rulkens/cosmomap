import type { Renderer } from '../../../../../../../@types/rendering/Renderer';
import { releaseKeyed } from '../../../../../../../services/gpu/resources/releaseKeyed';
import type { PlacementDef } from '../../@types/PlacementDef';

/** The field's off edge: frees the scan tables; the small buffers stay. */
export function releasePlacementResources(placement: Renderer<PlacementDef>): void {
  releaseKeyed(placement.resources.scans);
}
