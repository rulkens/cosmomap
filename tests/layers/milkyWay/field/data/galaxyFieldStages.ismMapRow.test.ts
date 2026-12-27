/**
 * Risk: the row asks for the fluid's many dispatches again on every frame it spends waiting, or
 * runs them for a galaxy that asks for none.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ran = vi.hoisted(() => [] as string[]);

vi.mock('../../../../../src/layers/milkyWay/field/ismMap/utils/ismMapGridRadiusOrDefault', () => ({
  ismMapGridRadiusOrDefault: () => ({ rMin: 1, rMax: 10 }),
}));
vi.mock('../../../../../src/layers/milkyWay/field/ismMap/utils/clearIsmMapOutput', () => ({
  clearIsmMapOutput: () => ran.push('cleared'),
}));
vi.mock('../../../../../src/layers/milkyWay/field/ismMap/utils/writeIsmMapGrid', () => ({
  writeIsmMapGrid: () => {},
}));

import type { IsmMapFluidRequest } from '../../../../../src/layers/milkyWay/field/ismMap/render/@types/IsmMapFluidRequest';
import type { FieldStageContext } from '../../../../../src/layers/milkyWay/field/stages/@types/FieldStageContext';
import { GALAXY_FIELD_STAGES } from '../../../../../src/layers/milkyWay/field/data/galaxyFieldStages.constants';

const encoder = {} as GPUCommandEncoder;
const ismMap = GALAXY_FIELD_STAGES.find((stage) => stage.name === 'ismMap')!;
const run = (steps: number) => {
  const input = {
    geometry: { outerRadius: 10 },
    fieldTuning: { ismMap: { generator: 'fluid' }, ismMapFluid: { steps } },
  };
  let requested: IsmMapFluidRequest | null = null;
  const slot = {
    lastRequest: () => requested,
    committed: () => null,
    load: async (request: IsmMapFluidRequest) => {
      requested = request;
      ran.push(request.setup ? 'fluid' : 'superseded');
    },
  };
  const ctx = { input, model: { armForcing: new Float32Array(1) }, ism: {}, ismMap: slot };
  const step = () => ismMap.run(ctx as unknown as FieldStageContext, encoder, [steps]);
  return [step(), step()];
};

describe('the ismMap stage row', () => {
  beforeEach(() => void (ran.length = 0));

  it('asks once for the fluid while it waits for it', () => {
    expect(run(10)).toEqual(['pending', 'pending']);
    expect(ran).toEqual(['fluid']);
  });

  it('clears the map and supersedes the run for a fluid of no steps', () => {
    run(0);
    expect(ran).toEqual(['cleared', 'superseded']);
  });
});
