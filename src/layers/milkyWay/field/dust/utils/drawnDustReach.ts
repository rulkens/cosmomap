import type { FieldDustLayer } from '../../render/@types/FieldDustLayer';

/**
 * The reach R that `dustSliceEdges` partitions. The map-read layer reaches its grid's edge,
 * far past the splats' R: sized from the splats, one near slice holds the eye's side of the
 * disc, and the young light there shows as a grey, undusted band along the mid-plane.
 */
export function drawnDustReach(splatReachR: number, layer: FieldDustLayer | null): number {
  return layer ? layer.values.rMax : splatReachR;
}
