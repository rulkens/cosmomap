import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { fewestNodes } from '../../../../../../utils/galaxy/structure/curves/nodes/fewestNodes';
import { sampleCurve } from '../../../../../../utils/galaxy/structure/curves/nodes/sampleCurve';
import { INVENTED_ARMS } from '../../../data/inventedArms.constants';

/**
 * A drawn curve in fewer points, its smooth line within `INVENTED_ARMS.sparse`. Its ends stay, and
 * each of `roots` (where a spur leaves it: a node of the curve) stays a point.
 */
export function sparseNodes(
  nodes: readonly GalaxyCurveNode[],
  roots: readonly GalaxyCurveNode[] = [],
): GalaxyCurveNode[] {
  if (nodes.length <= 3) return [...nodes];
  const { sparse } = INVENTED_ARMS;
  const line = sampleCurve(nodes);
  const peak = Math.max(...nodes.map((node) => node.contrast));
  const keep = line.flatMap((node, i) =>
    roots.some((root) => root.angle === node.angle && root.radius === node.radius) ? [i] : [],
  );
  const tolerance = (node: GalaxyCurveNode) => ({
    place: sparse.place * node.width,
    width: sparse.width * node.width,
    contrast: sparse.contrast * peak,
  });
  return fewestNodes(line, tolerance, keep).map((i) => line[i]!);
}
