import type { GalaxyArmCurve } from '../../../../../../../@types/galaxy/GalaxyArmCurve';
import { sampleCurve } from '../../../../../../../utils/galaxy/structure/curves/nodes/sampleCurve';
import type { OwnQuantity } from '../../@types/OwnQuantity';
import { OWN_QUANTITIES } from '../../data/ownQuantities.constants';
import {
  REDRAW_ARM_REACH,
  REDRAW_EXCESS_SIDE,
  REDRAW_MOST_STRENGTH,
  REDRAW_STEP,
  REDRAW_TAPER,
} from '../../data/redraw.constants';

const SIDE = REDRAW_EXCESS_SIDE;
const CELL = 2 / SIDE;
const at = (i: number) => (i + 0.5) * CELL - 1;
const cellOf = (v: number) => Math.min(SIDE - 1, Math.max(0, Math.floor((v + 1) / CELL)));
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/**
 * What `curves` add to the level between the arms, on a square grid (`REDRAW_EXCESS_SIDE`): a field with no edge anywhere, a
 * real arm's cross profile (`profile`) along each curve, its ends run out to nothing.
 */
export function armExcessOf(
  curves: readonly GalaxyArmCurve[],
  usual: number,
  profile: (name: OwnQuantity, r: number, offset: number) => number,
): Readonly<Record<OwnQuantity, Float32Array>> {
  // Where curves meet the strongest of them speaks, above the level and below: a sum would pile up.
  const over = OWN_QUANTITIES.map(() => new Float32Array(SIDE * SIDE));
  const under = OWN_QUANTITIES.map(() => new Float32Array(SIDE * SIDE));
  const felt = new Float32Array(SIDE * SIDE);
  const [away, strength, outer] = [felt.slice(), felt.slice(), felt.slice()];
  const touched: number[] = [];
  for (const { nodes } of curves) {
    let arc = 0;
    const samples = sampleCurve(nodes, REDRAW_STEP).map((node, i, all) => {
      const last = all[i - 1] ?? node;
      const [x, z] = [node.radius * Math.cos(node.angle), node.radius * Math.sin(node.angle)];
      arc += Math.hypot(
        x - last.radius * Math.cos(last.angle),
        z - last.radius * Math.sin(last.angle),
      );
      return { ...node, x, z, arc };
    });
    let heardAt = -Infinity;
    for (const node of samples) {
      const width = Math.max(node.width, 0.01);
      const end = Math.min(node.arc, arc - node.arc);
      // A wide arm covers many cells per sample, and needs fewer samples.
      if (node.arc - heardAt < width / 5 && end > 0) continue;
      heardAt = node.arc;
      const taper = smooth(end / Math.min(REDRAW_TAPER.widths * width, REDRAW_TAPER.share * arc));
      const strong = Math.min(REDRAW_MOST_STRENGTH, Math.max(0, node.contrast / usual)) * taper;
      const reach = REDRAW_ARM_REACH * width;
      for (let row = cellOf(node.z - reach); row <= cellOf(node.z + reach); row++) {
        for (let column = cellOf(node.x - reach); column <= cellOf(node.x + reach); column++) {
          const [x, z] = [at(column), at(row)];
          const square = ((x - node.x) ** 2 + (z - node.z) ** 2) / (width * width);
          if (square >= REDRAW_ARM_REACH ** 2) continue;
          const cell = row * SIDE + column;
          const heard = (0.05 + strong) * Math.exp(-square);
          if (heard <= felt[cell]!) continue;
          if (felt[cell] === 0) touched.push(cell);
          felt[cell] = heard;
          away[cell] = Math.sqrt(square);
          strength[cell] = strong;
          // Outward or inward, traded smoothly across the curve and past its ends.
          outer[cell] = smooth((Math.sqrt(x * x + z * z) - node.radius) / width + 0.5);
        }
      }
    }
    for (const cell of touched) {
      const r = Math.hypot(at(cell % SIDE), at(Math.floor(cell / SIDE)));
      for (const [i, name] of OWN_QUANTITIES.entries()) {
        const share = outer[cell]!;
        const value =
          strength[cell]! *
          (share * profile(name, r, away[cell]!) + (1 - share) * profile(name, r, -away[cell]!));
        over[i]![cell] = Math.max(over[i]![cell]!, value);
        under[i]![cell] = Math.min(under[i]![cell]!, value);
      }
      felt[cell] = 0;
    }
    touched.length = 0;
  }
  return Object.fromEntries(
    OWN_QUANTITIES.map((name, i) => [
      name,
      over[i]!.map((value, cell) => value + under[i]![cell]!),
    ]),
  ) as Record<OwnQuantity, Float32Array>;
}
