import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { armStrengthOf } from '../armStrengthOf';
import { withCurves } from './withCurves';

/** Arms never scale to nothing, which no later factor could bring back. */
const LEAST = 0.05;

/** `galaxy` with every point's contrast times one factor, so the arms' mean is `strength`. */
export function withArmStrength(galaxy: Galaxy, strength: number): Galaxy {
  const now = armStrengthOf(galaxy.arms);
  if (now === null || now <= 0) return galaxy;
  const scale = Math.max(LEAST, strength) / now;
  if (Math.abs(scale - 1) < 1e-9) return galaxy;
  return withCurves(galaxy, (curves) =>
    curves.map((curve) => ({
      ...curve,
      nodes: curve.nodes.map((node) => ({ ...node, contrast: node.contrast * scale })),
    })),
  );
}
