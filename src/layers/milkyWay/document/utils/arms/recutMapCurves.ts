import type { StructureRecut } from '../../../../../@types/galaxy/edit/StructureRecut';
import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import { joinCurves } from '../../../../../utils/galaxy/structure/curves/joinCurves';
import { nodeForCut } from '../../../../../utils/galaxy/structure/curves/nodes/nodeForCut';
import { splitCurve } from '../../../../../utils/galaxy/structure/curves/splitCurve';

/**
 * The maps' curves after `recut` of `galaxy`'s arms, `galaxy` as it was before. A split cuts the
 * curve its maps were drawn for at the matching place, and a join joins the two, so each stretch of
 * light keeps the arm strength it has.
 */
export function recutMapCurves(galaxy: Galaxy, recut: StructureRecut): Galaxy['maps']['curves'] {
  const { curves } = galaxy.maps;
  if (recut.type === 'join') {
    const { keep, other } = recut;
    // Short of both, a copy is joined: the maps keep the curve its light was borrowed from.
    const both = [keep, other].every((id) => curves.some((c) => c.id === id));
    return both ? joinCurves(curves, keep, other) : curves;
  }
  const { id, node, outer } = recut;
  const curve = galaxy.arms.find((c) => c.id === id)!;
  // A copied curve has no curve of its own in the maps; both halves go on borrowing by `look`.
  const drawn = curves.find((c) => c.id === id);
  if (!drawn) return curves;
  const point = curve.nodes[node]!;
  let nodes = drawn.nodes;
  let cut = nodes.findIndex((n) => n.angle === point.angle && n.radius === point.radius);
  // A point moved since is cut where the drawn curve comes nearest to it.
  if (cut <= 0 || cut >= nodes.length - 1) ({ nodes, index: cut } = nodeForCut(nodes, point));
  const cuttable = curves.map((c) => (c === drawn ? { ...c, nodes } : c));
  return splitCurve(cuttable, id, cut, outer);
}
