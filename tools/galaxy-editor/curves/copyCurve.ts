import { wrapRadPositive } from '../../../src/utils/math/wrapRadPositive';
import { wrapRad } from '../../../src/utils/math/wrapRad';
import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { curveArcLengths } from './curveArcLengths';
import { sampleCurve } from '../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';

const TURN = 2 * Math.PI;

/** The angle at which a curve first crosses `radius`, if it gets there. */
function angleAt(nodes: readonly GalaxyCurveNode[], radius: number): number | null {
  const i = nodes.findIndex(
    (node, k) => k > 0 && (nodes[k - 1]!.radius - radius) * (node.radius - radius) <= 0,
  );
  if (i < 0) return null;
  const [a, b] = [nodes[i - 1]!, nodes[i]!];
  const t = a.radius === b.radius ? 0 : Math.log(radius / a.radius) / Math.log(b.radius / a.radius);
  return a.angle + t * (b.angle - a.angle);
}

/**
 * The arms plus a copy of curve `id`, last in the list, turned to the middle of the widest angular
 * gap between arms at its middle radius. It borrows its light and dust from the original.
 */
export function copyCurve(arms: readonly GalaxyArmCurve[], id: string): readonly GalaxyArmCurve[] {
  const source = arms.find((curve) => curve.id === id)!;
  const samples = sampleCurve(source.nodes);
  const along = curveArcLengths(samples);
  const half = along[along.length - 1]! / 2;
  const middle = samples[along.findIndex((s) => s >= half)]!;

  const taken = arms
    .filter((curve) => curve.kind === 'arm')
    .map((curve) =>
      curve === source ? middle.angle : angleAt(sampleCurve(curve.nodes), middle.radius),
    )
    .filter((angle) => angle !== null)
    .map(wrapRadPositive)
    .sort((a, b) => a - b);
  let gap = { from: middle.angle, size: 0 };
  taken.forEach((from, i) => {
    const size = (taken[i + 1] ?? taken[0]! + TURN) - from;
    if (size > gap.size) gap = { from, size };
  });
  const turn = gap.size > 0 ? wrapRad(gap.from + gap.size / 2 - middle.angle) : Math.PI;

  const look = source.look ?? source.id;
  let n = 1;
  while (arms.some((curve) => curve.id === `${look}-copy-${n}`)) n++;
  const nodes = source.nodes.map((node) => ({ ...node, angle: node.angle + turn }));
  return [...arms, { ...source, id: `${look}-copy-${n}`, look, parent: null, nodes }];
}
