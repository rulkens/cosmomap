/** Risk: HII regions jump about while an arm is dragged. */
import { describe, expect, it } from 'vitest';
import { knotRegions } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/knotRegions';
import { drawnArmsRequestOf } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/drawnArmsRequestOf';
import { invented } from '../../drawnArms/inventedSpiral';

describe('knotRegions', () => {
  it('keeps every region but the dragged arm’s where it was', () => {
    const request = drawnArmsRequestOf(invented('Sc'))!;
    const [first, ...rest] = request.arms;
    const turned = first!.nodes.map((node) => ({ ...node, angle: node.angle + 1 }));
    const places = (arms: typeof request.arms) =>
      new Set(knotRegions({ ...request, arms }, () => 1).map(([x, z]) => `${x} ${z}`));
    const before = places(request.arms);
    const without = places(rest);
    const after = places([{ ...first!, nodes: turned }, ...rest]);
    const stayed = [...without].filter((place) => before.has(place));
    expect(stayed.length).toBeGreaterThan(20);
    expect(stayed.filter((place) => after.has(place)).length).toBeGreaterThan(0.9 * stayed.length);
  });
});
