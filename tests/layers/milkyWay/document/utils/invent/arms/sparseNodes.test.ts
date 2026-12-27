/** Risk: fewer points move an invented curve, change its width or brightness, or lose a spur's root. */
import { describe, expect, it } from 'vitest';
import type { GalaxyCurveNode } from '../../../../../../../src/@types/galaxy/GalaxyCurveNode';
import { INVENTED_ARMS } from '../../../../../../../src/layers/milkyWay/document/data/inventedArms.constants';
import { inventArms } from '../../../../../../../src/layers/milkyWay/document/utils/invent/arms/inventArms';
import { sparseNodes } from '../../../../../../../src/layers/milkyWay/document/utils/invent/arms/sparseNodes';
import { sampleCurve } from '../../../../../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';

const place = (n: GalaxyCurveNode) =>
  [n.radius * Math.cos(n.angle), n.radius * Math.sin(n.angle)] as const;

/** The nearest of a finely sampled line's nodes to `node`. */
const nearest = (line: readonly GalaxyCurveNode[], node: GalaxyCurveNode) => {
  const [x, y] = place(node);
  const away = (n: GalaxyCurveNode) => Math.hypot(place(n)[0] - x, place(n)[1] - y);
  return line.reduce((best, n) => (away(n) < away(best) ? n : best));
};

describe('sparseNodes', () => {
  it('holds place, width and contrast of the drawn curve, and keeps ends and roots', () => {
    const { sparse } = INVENTED_ARMS;
    const arms = [1, 2, 3].flatMap((seed) =>
      inventArms({ seed, stage: 3, bar: null }).filter((curve) => curve.kind === 'arm'),
    );
    let [before, after] = [0, 0];
    for (const { nodes } of arms) {
      const root = nodes[Math.floor(nodes.length / 2)]!;
      const few = sparseNodes(nodes, [root]);
      expect(few[0]).toBe(nodes[0]);
      expect(few.at(-1)).toBe(nodes.at(-1));
      expect(few).toContain(root);
      const drawn = sampleCurve(few, 0.001);
      const peak = Math.max(...nodes.map((n) => n.contrast));
      for (const was of sampleCurve(nodes)) {
        const is = nearest(drawn, was);
        const [a, b] = [place(was), place(is)];
        // A hair over: the limit is checked against the line as chords.
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1.05 * sparse.place * was.width);
        expect(Math.abs(is.width - was.width)).toBeLessThan(1.05 * sparse.width * was.width);
        expect(Math.abs(is.contrast - was.contrast)).toBeLessThan(1.05 * sparse.contrast * peak);
      }
      before += nodes.length;
      after += few.length;
    }
    expect(after).toBeLessThan(0.75 * before);
  });
});
