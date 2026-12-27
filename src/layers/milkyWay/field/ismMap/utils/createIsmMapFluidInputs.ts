import type { GalaxyFieldMixtureInput } from '../../mixture/@types/GalaxyFieldMixtureInput';
import type { IsmMapArmForcing } from '../@types/IsmMapArmForcing';
import type { IsmMapFluidEvents } from '../@types/IsmMapFluidEvents';
import type { GalaxyFieldModel } from '../../@types/GalaxyFieldModel';
import { createDerived } from '../../../../../utils/cache/createDerived';
import { buildGalaxyIsmMapArmForcing } from './buildGalaxyIsmMapArmForcing';
import { buildGalaxyIsmMapFluidEvents } from './buildGalaxyIsmMapFluidEvents';

const NO_FORCING: IsmMapArmForcing = new Float32Array(0);
const NO_EVENTS: IsmMapFluidEvents = [];

/**
 * The fluid generator's two CPU inputs, which exist only while it runs; off, both are empty.
 * Per instance, like every derived node of a model builder.
 */
export function createIsmMapFluidInputs(): (
  input: GalaxyFieldMixtureInput,
) => Pick<GalaxyFieldModel, 'armForcing' | 'fluidEvents'> {
  const fluidOn = (input: GalaxyFieldMixtureInput): boolean =>
    input.geometry !== null &&
    input.fieldTuning.ismMap.generator !== 'none' &&
    input.fieldTuning.ismMapFluid.steps > 0;

  /** Plain call: the builder memoises on exactly the arm fields it reads, and returns the same array while they hold. */
  const armForcing = (input: GalaxyFieldMixtureInput): IsmMapArmForcing =>
    input.geometry && fluidOn(input)
      ? buildGalaxyIsmMapArmForcing(input.geometry, input.fieldTuning)
      : NO_FORCING;

  const fluidEvents = createDerived<IsmMapFluidEvents, GalaxyFieldMixtureInput>({
    key: (input) => [armForcing(input), input.geometry, input.fieldTuning.ismMapFluid, input.seed],
    compute: (input) =>
      input.geometry && fluidOn(input)
        ? buildGalaxyIsmMapFluidEvents(input.geometry, input.fieldTuning, input.seed)
        : NO_EVENTS,
  });

  return (input) => ({ armForcing: armForcing(input), fluidEvents: fluidEvents.get(input) });
}
