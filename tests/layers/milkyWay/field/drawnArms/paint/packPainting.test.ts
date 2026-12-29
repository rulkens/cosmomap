/** Risk: the shader is handed a drawn arm that is faint in its middle, or off its own course. */
import { describe, expect, it } from 'vitest';
import type { PaintArm } from '../../../../../../src/layers/milkyWay/field/drawnArms/@types/PaintArm';
import { packPainting } from '../../../../../../src/layers/milkyWay/field/drawnArms/paint/packPainting';

const flat = (n: number, value: number) => Array.from({ length: n }, () => value);
/** An arc at radius 0.5 from angle 0 to 0.8, about four of its widths. */
const arm: PaintArm = {
  a: Array.from({ length: 6 }, (_, i) => 0.16 * i),
  u: flat(6, Math.log(0.5)),
  lw: flat(6, Math.log(0.094)),
  dw: flat(6, 0),
  ay: flat(6, 1),
  ao: flat(6, 1),
  ad: flat(6, 1),
  off: flat(6, 0),
  main: true,
};
/** The packed points of `arm`, twelve floats each. */
const points = () => {
  const packed = packPainting(
    {
      arms: [arm],
      py: flat(16, 0),
      po: flat(16, 0),
      pd: flat(16, 0),
      kc: 0,
      lop: flat(72, 0),
      end: flat(7, 0),
    },
    10,
  ).points;
  return Array.from({ length: packed.length / 12 }, (_, i) => packed.subarray(12 * i, 12 * i + 12));
};

describe('packPainting', () => {
  it('a short drawn arm keeps full strength in its middle', () => {
    const taper = points().map((point) => point[3]!);
    expect(taper[Math.floor(taper.length / 2)]).toBeCloseTo(1, 5);
    expect([taper[0], taper.at(-1)]).toEqual([0, 0]);
  });

  it('the points of an arm follow its knots', () => {
    const list = points();
    // three points a stretch between two knots, and the last knot
    expect(list).toHaveLength(16);
    list.forEach(([x, y], i) => {
      expect(Math.hypot(x!, y!)).toBeCloseTo(0.5, 5);
      expect(Math.atan2(y!, x!)).toBeCloseTo((0.8 * i) / 15, 5);
    });
  });
});
