import type { CurveFitSample } from '../../../../../@types/galaxy/CurveFitSample';
import type { GalaxyCurveNode } from '../../../../../@types/galaxy/GalaxyCurveNode';
import { dropZigzags } from './dropZigzags';
import { fewestNodes } from './fewestNodes';
import { repairWidths } from './repairWidths';
import { nearestAngle } from '../../../../math/nearestAngle';

/** Disc radii: how far the new line may leave the smoothed old one. */
const TOLERANCE = 0.004;
const WIDTH_TOLERANCE = 0.15;
// Smoothed away before the fit: a kink narrower than this share of the arm's width.
const SMOOTHING = 0.25;
const STEP = 0.008;

/** The old line, straight between its nodes in angle and radius, every `STEP` or less. */
function resample(nodes: readonly GalaxyCurveNode[]): CurveFitSample[] {
  const at = (a: GalaxyCurveNode, b: GalaxyCurveNode, t: number): CurveFitSample => {
    const angle = a.angle + (b.angle - a.angle) * t;
    const radius = a.radius + (b.radius - a.radius) * t;
    return {
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      width: a.width + (b.width - a.width) * t,
      contrast: a.contrast + (b.contrast - a.contrast) * t,
      unsure: a.unsure === true,
    };
  };
  const out: CurveFitSample[] = [];
  for (let i = 0; i + 1 < nodes.length; i++) {
    const a = nodes[i]!;
    const b = nodes[i + 1]!;
    const arc = Math.hypot(b.radius - a.radius, (b.angle - a.angle) * ((a.radius + b.radius) / 2));
    const steps = Math.max(1, Math.ceil(arc / STEP));
    for (let s = 0; s < steps; s++) out.push(at(a, b, s / steps));
  }
  out.push(at(nodes.at(-2)!, nodes.at(-1)!, 1));
  return out;
}

/** A Gaussian along the line, narrowing to nothing at the ends so they stay put. */
function smooth(line: readonly CurveFitSample[]): CurveFitSample[] {
  return line.map((sample, i) => {
    const sigma = Math.max(1, (SMOOTHING * sample.width) / STEP);
    const reach = Math.min(Math.ceil(2.5 * sigma), i, line.length - 1 - i);
    let x = 0;
    let y = 0;
    let width = 0;
    let total = 0;
    for (let k = -reach; k <= reach; k++) {
      const weight = Math.exp(-0.5 * (k / sigma) ** 2);
      x += weight * line[i + k]!.x;
      y += weight * line[i + k]!.y;
      width += weight * line[i + k]!.width;
      total += weight;
    }
    return { ...sample, x: x / total, y: y / total, width: width / total };
  });
}

/**
 * A densely noded curve as the few points whose smooth line keeps its course: points are taken
 * from the smoothed old line. Contrast is not held: a tracer's is too noisy to spend points on.
 */
export function reduceNodes(nodes: readonly GalaxyCurveNode[]): GalaxyCurveNode[] {
  if (nodes.length <= 3) return [...nodes];
  const line = smooth(resample(dropZigzags(repairWidths(nodes))));
  const angles: number[] = [];
  for (const [i, s] of line.entries()) {
    angles.push(nearestAngle(Math.atan2(s.y, s.x), angles[i - 1] ?? nodes[0]!.angle));
  }
  const dense = line.map((s, i) => ({
    angle: angles[i]!,
    radius: Math.hypot(s.x, s.y),
    width: s.width,
    contrast: s.contrast,
  }));
  const chosen = fewestNodes(dense, (node) => ({
    place: TOLERANCE,
    width: WIDTH_TOLERANCE * node.width,
    contrast: Infinity,
  }));
  return chosen.map((i, k) => {
    const stretch = line.slice(i, chosen[k + 1] ?? i + 1);
    const unsure = stretch.filter((p) => p.unsure).length * 2 > stretch.length;
    return { ...dense[i]!, ...(unsure ? { unsure: true as const } : {}) };
  });
}
