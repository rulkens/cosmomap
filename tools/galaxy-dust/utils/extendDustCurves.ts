import type { GalaxyStructure } from '../@types/GalaxyStructure';
import type { GalaxyStructureCurve } from '../@types/GalaxyStructureCurve';
import type { GalaxyDustGuide } from '../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';

const STEP_RADIANS = 0.1;
const MAX_STEPS = 40;

/**
 * Arms that stop at unmeasured sky run on into it along their outer pitch: a trace ends where the
 * data does, the galaxy does not.
 */
export function extendDustCurves(
  structure: GalaxyStructure,
  { az, rings, coverage }: GalaxyDustGuide,
  rMin: number,
): GalaxyStructure {
  const covered = (angle: number, radius: number) => {
    const x = Math.floor(((((angle / (2 * Math.PI)) % 1) + 1) % 1) * az);
    const y = Math.floor((1 - Math.log(radius) / Math.log(rMin)) * rings);
    return y < rings && coverage[Math.max(0, y) * az + x]! >= 0.6;
  };
  const extend = (curve: GalaxyStructureCurve): GalaxyStructureCurve => {
    const { nodes } = curve;
    const end = nodes[nodes.length - 1]!;
    const back = nodes[Math.floor(nodes.length * 0.6)]!;
    const turn = end.angle - back.angle;
    if (curve.kind !== 'arm' || Math.abs(turn) < 0.2) return curve;
    const pitch = Math.max(0, Math.log(end.radius / back.radius) / Math.abs(turn));
    const step = Math.sign(turn) * STEP_RADIANS;
    const at = (k: number) => ({
      angle: end.angle + k * step,
      radius: end.radius * Math.exp(pitch * k * STEP_RADIANS),
    });
    const ahead = [2, 4, 6].map(at);
    if (ahead.every((point) => covered(point.angle, point.radius))) return curve;
    // The loose end's `gas` has tapered to nothing: the run-on carries the body's.
    const more = Array.from({ length: MAX_STEPS }, (_, k) => ({
      ...end,
      ...at(k + 1),
      gas: back.gas,
    })).filter((node) => node.radius < 1);
    return { ...curve, nodes: [...nodes, ...more] };
  };
  return { ...structure, curves: structure.curves.map(extend) };
}
