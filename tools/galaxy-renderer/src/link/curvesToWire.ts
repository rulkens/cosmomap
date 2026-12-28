import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import { wireNode } from './wireNode';

/** Curves by id, so a link can carry one of them; each one's points are one string. */
export function curvesToWire(curves: readonly GalaxyArmCurve[]) {
  return Object.fromEntries(
    curves.map(({ id, nodes, ...rest }) => [id, { ...rest, nodes: nodes.map(wireNode).join(' ') }]),
  );
}
