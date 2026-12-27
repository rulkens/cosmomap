/** Risk: dragging one arm reshuffles the light of the others, so the galaxy flickers. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { describeArms } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/describeArms';
import { drawnArmsRequestOf } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/drawnArmsRequestOf';
import { invented } from '../../drawnArms/inventedSpiral';

const templates = JSON.parse(readFileSync('public/lut/drawnArms/templates.json', 'utf8'));

describe('describeArms', () => {
  it('keeps every other arm, and the inner knots, when one arm grows', () => {
    const request = drawnArmsRequestOf(invented('Sb'))!;
    const [first, ...rest] = request.arms;
    const tip = first!.nodes.at(-1)!;
    const grown = {
      ...request,
      arms: [{ ...first!, nodes: [...first!.nodes, { ...tip, angle: tip.angle + 1 }] }, ...rest],
    };
    const before = describeArms(request, templates);
    const after = describeArms(grown, templates);
    expect(after.arms.slice(1)).toEqual(before.arms.slice(1));
    const inner = Array.from(before.arms[0]!.ad).slice(0, 5);
    expect(Array.from(after.arms[0]!.ad).slice(0, 5)).toEqual(inner);
  });

  it('lets an arm all but vanish along its length, as measured ones do', () => {
    let faint = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const request = drawnArmsRequestOf(invented('Sb', seed))!;
      // Drawn evenly strong, so only the painter's own variation shows.
      const even = request.arms.map((arm) => ({
        ...arm,
        nodes: arm.nodes.map((node) => ({ ...node, contrast: request.usualContrast })),
      }));
      for (const arm of describeArms({ ...request, arms: even }, templates).arms) {
        const light = Array.from(arm.ao, (value) => Math.log1p(Math.exp(2 * value)));
        const median = [...light].sort((a, b) => a - b)[light.length >> 1]!;
        faint += light.filter((value) => value < 0.15 * median).length;
      }
    }
    expect(faint).toBeGreaterThan(0);
  });
});
