import type { GalaxyCurveNode } from '../../../../../../../@types/galaxy/GalaxyCurveNode';
import { sampleCurve } from '../../../../../../../utils/galaxy/structure/curves/nodes/sampleCurve';
import type { ArmField } from '../../@types/ArmField';
import {
  REDRAW_ARM_REACH,
  REDRAW_END,
  REDRAW_FIELD_SIDE,
  REDRAW_STEP,
} from '../../data/redraw.constants';

const CELL = 2 / REDRAW_FIELD_SIDE;

/** The nearest of `curves`, measured in its own widths, at every place of the disc. */
export function armFieldOf(
  curves: readonly { readonly nodes: readonly GalaxyCurveNode[] }[],
): ArmField {
  const side = REDRAW_FIELD_SIDE;
  const offset = new Float32Array(side * side).fill(REDRAW_ARM_REACH);
  const strength = new Float32Array(side * side);
  const heard = new Float32Array(side * side);
  const curve = new Int16Array(side * side);
  const along = new Float32Array(side * side);
  const at = (i: number) => (i + 0.5) * CELL - 1;
  const cellOf = (v: number) => Math.min(side - 1, Math.max(0, Math.floor((v + 1) / CELL)));
  for (const [index, { nodes }] of curves.entries()) {
    let [arc, lastX, lastZ] = [0, NaN, NaN];
    const samples = sampleCurve(nodes, REDRAW_STEP);
    const length = samples.reduce((sum, node, i) => {
      const last = samples[i - 1] ?? node;
      return sum + Math.hypot(node.radius - last.radius, (node.angle - last.angle) * node.radius);
    }, 0);
    let heardAt = -Infinity;
    for (const node of samples) {
      const [x, z] = [node.radius * Math.cos(node.angle), node.radius * Math.sin(node.angle)];
      if (!Number.isNaN(lastX)) arc += Math.hypot(x - lastX, z - lastZ);
      [lastX, lastZ] = [x, z];
      const width = Math.max(node.width, 0.01);
      // A wide arm covers many cells per sample, and needs fewer samples.
      if (arc - heardAt < width / 5) continue;
      heardAt = arc;
      const reach = REDRAW_ARM_REACH * width;
      // An arm trails in and out; it does not stop as wide and as bright as it runs.
      const end = Math.min(1, Math.max(0, Math.min(arc, length - arc) / (REDRAW_END * width)));
      const contrast = node.contrast * end * (2 - end);
      for (let row = cellOf(z - reach); row <= cellOf(z + reach); row++) {
        for (let column = cellOf(x - reach); column <= cellOf(x + reach); column++) {
          const [u, v] = [at(column), at(row)];
          const square = ((u - x) ** 2 + (v - z) ** 2) / (width * width);
          const cell = row * side + column;
          if (square >= REDRAW_ARM_REACH ** 2) continue;
          // The curve felt most, not the nearest: a faint spur must not cut a hole in a strong arm.
          const loudest = 0.2 * end + Math.max(0, contrast);
          if (loudest <= heard[cell]!) continue;
          const felt = loudest * Math.exp(-square);
          if (felt <= heard[cell]!) continue;
          const distance = Math.sqrt(square);
          heard[cell] = felt;
          curve[cell] = index;
          along[cell] = arc;
          offset[cell] = u * u + v * v < node.radius ** 2 ? -distance : distance;
          // Gone by the reach, so that nothing steps where the curve stops being heard.
          strength[cell] = contrast * Math.min(1, 2 * (REDRAW_ARM_REACH - distance));
        }
      }
    }
  }
  // Read by cell, not between cells: between two curves the offset turns from + to -, not through 0.
  const read = (values: Float32Array | Int16Array) => (x: number, z: number) =>
    values[cellOf(z) * side + cellOf(x)]!;
  return { offset: read(offset), strength: read(strength), curve: read(curve), arc: read(along) };
}
