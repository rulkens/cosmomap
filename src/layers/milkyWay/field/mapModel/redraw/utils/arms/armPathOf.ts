import type { GalaxyCurveNode } from '../../../../../../../@types/galaxy/GalaxyCurveNode';
import { sampleCurve } from '../../../../../../../utils/galaxy/structure/curves/nodes/sampleCurve';
import type { ArmPath } from '../../@types/ArmPath';
import { REDRAW_STEP } from '../../data/redraw.constants';

export function armPathOf(nodes: readonly GalaxyCurveNode[]): ArmPath {
  const points = sampleCurve(nodes, REDRAW_STEP).map(({ angle, radius, width }) => ({
    x: radius * Math.cos(angle),
    z: radius * Math.sin(angle),
    width: Math.max(width, 0.01),
  }));
  let arc = 0;
  return points.map((point, i) => {
    const [a, b] = [points[i - 1] ?? point, points[i + 1] ?? point];
    arc += Math.hypot(point.x - a.x, point.z - a.z);
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const forward = [(b.x - a.x) / length, (b.z - a.z) / length] as const;
    const [nx, nz] = [-forward[1], forward[0]];
    const out = nx * point.x + nz * point.z < 0 ? -1 : 1;
    return { ...point, arc, forward, normal: [out * nx, out * nz] as const };
  });
}
