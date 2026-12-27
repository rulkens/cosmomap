/** Risk: an invented galaxy opens with its donor's light, or a dust edit quilts again. */
import { describe, expect, it, vi } from 'vitest';
import type { GeneratedMaps } from '../../../../../../src/layers/milkyWay/@types/galaxy/GeneratedMaps';
import { createMapModelSlot } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/createMapModelSlot';
import type { MapModelInput } from '../../../../../../src/layers/milkyWay/field/mapModel/@types/MapModelInput';
import { createPatchGenerator } from '../../../../../../src/layers/milkyWay/field/dustPatches/utils/createPatchGenerator';
import { invented } from '../../drawnArms/inventedSpiral';

const sent: MapModelInput[] = [];
vi.mock('../../../../../../src/services/taskPool/runTask', () => ({
  runTask: async (_: string, input: MapModelInput) => {
    sent.push(input);
    return { seq: sent.length, changed: {} };
  },
}));

describe('createMapModelSlot', () => {
  it('generates an unedited invented spiral once, through dust edits', async () => {
    const generated = { regions: [] } as unknown as GeneratedMaps;
    const make = vi.fn(async () => generated);
    const finish = vi.fn(async () => generated);
    const { generate } = createPatchGenerator(make, finish, () => {});
    const slot = createMapModelSlot(() => {}, generate);
    const galaxy = invented('Sc');
    const input = { galaxy } as unknown as MapModelInput;
    await slot.load(input);
    await slot.load({ ...input, galaxy: { ...galaxy, dust: { ...galaxy.dust, meanAv: 2 } } });
    expect(make).toHaveBeenCalledTimes(1);
    expect(sent.map((s) => s.generated)).toEqual([generated, generated]);
  });
});
