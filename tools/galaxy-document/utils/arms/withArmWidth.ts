import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { armWidthOf } from '../armWidthOf';
import { withCurves } from './withCurves';

/** Share of the outer radius no point is widened past. */
const WIDEST = 0.3;
const LEAST = 0.005;

/**
 * `galaxy` with every point's width times one factor, so the arms' mean is `width` (share of the
 * outer radius) as far as the widest point allows.
 */
export function withArmWidth(galaxy: Galaxy, width: number): Galaxy {
  const now = armWidthOf(galaxy.arms);
  if (now === null || now <= 0) return galaxy;
  const widest = Math.max(...galaxy.arms.flatMap((curve) => curve.nodes.map((n) => n.width)));
  // A trace already past the limit keeps its widths; it only cannot grow.
  const scale = Math.min(Math.max(1, WIDEST / widest), Math.max(LEAST, width) / now);
  if (Math.abs(scale - 1) < 1e-9) return galaxy;
  return withCurves(galaxy, (curves) =>
    curves.map((curve) => ({
      ...curve,
      nodes: curve.nodes.map((node) => ({ ...node, width: node.width * scale })),
    })),
  );
}
