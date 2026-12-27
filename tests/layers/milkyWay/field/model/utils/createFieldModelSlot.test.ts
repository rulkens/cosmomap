/** Risk: an invented galaxy opens with its donor's light, or a dust edit quilts again. */
import { describe, expect, it, vi } from 'vitest';
import type { GeneratedMaps } from '../../../../../../src/layers/milkyWay/@types/galaxy/GeneratedMaps';
import { createFieldModelSlot } from '../../../../../../src/layers/milkyWay/field/model/utils/createFieldModelSlot';
import type { GalaxyFieldMixtureInput } from '../../../../../../src/layers/milkyWay/field/mixture/@types/GalaxyFieldMixtureInput';
import { createPatchGenerator } from '../../../../../../src/layers/milkyWay/field/dustPatches/utils/createPatchGenerator';
import { invented } from '../../drawnArms/inventedSpiral';

const sent: GalaxyFieldMixtureInput[] = [];
vi.mock('../../../../../../src/services/taskPool/runTask', () => ({
  runTask: async (_: string, input: GalaxyFieldMixtureInput) => {
    sent.push(input);
    return { seq: sent.length, changed: {} };
  },
}));

describe('createFieldModelSlot', () => {
  it('generates an unedited invented spiral once, through dust edits', async () => {
    const generated = { regions: [] } as unknown as GeneratedMaps;
    const make = vi.fn(async () => generated);
    const finish = vi.fn(async () => generated);
    const { generate } = createPatchGenerator(make, finish, () => {});
    const slot = createFieldModelSlot(() => {}, generate);
    const galaxy = invented('Sc');
    const input = { model: 'map', galaxy } as unknown as GalaxyFieldMixtureInput;
    await slot.load(input);
    await slot.load({ ...input, galaxy: { ...galaxy, dust: { ...galaxy.dust, meanAv: 2 } } });
    expect(make).toHaveBeenCalledTimes(1);
    expect(sent.map((s) => s.generated)).toEqual([generated, generated]);

    await slot.load({ ...input, model: 'field' } as unknown as GalaxyFieldMixtureInput);
    expect(sent.at(-1)!.generated).toBeNull();
  });
});
