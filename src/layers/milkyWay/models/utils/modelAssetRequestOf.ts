import type { MilkyWaySettings } from '../../@types/MilkyWaySettings';
import type { GalaxyModelName } from '../@types/GalaxyModelName';
import type { GalaxyFieldMixtureInput } from '../field/mixture/@types/GalaxyFieldMixtureInput';
import { fieldMixtureInputOf } from '../field/stages/utils/fieldMixtureInputOf';
import { milkyWayFieldTuningFor } from '../field/utils/milkyWayFieldTuningFor';
import { selectGalaxyModelName } from '../../state/milkyWay/selectors';

// Only the field has a CPU build. The disk's fade waits on the one slot, so a model with none
// asks for 'off', which commits at once.
const REQUEST_OF: Readonly<
  Record<GalaxyModelName, (settings: MilkyWaySettings) => GalaxyFieldMixtureInput | 'off'>
> = {
  sprites: () => 'off',
  field: ({ field: { dust, exposure } }) =>
    fieldMixtureInputOf(milkyWayFieldTuningFor(dust, exposure)),
};

/** What the Layer's asset row loads for the model that is on. */
export function modelAssetRequestOf(settings: MilkyWaySettings): GalaxyFieldMixtureInput | 'off' {
  return REQUEST_OF[selectGalaxyModelName(settings)](settings);
}
