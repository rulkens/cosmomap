import type { AssetWiringRow } from '../../../@types/loading/AssetWiringRow';
import type { MilkyWayAssetKey } from '../@types/MilkyWayAssetKey';
import { fieldMixtureInputOf } from './stages/utils/fieldMixtureInputOf';
import { selectMilkyWayParts } from '../state/milkyWay/selectors';
import type { MilkyWayRuntime } from '../@types/MilkyWayRuntime';

/**
 * The field model's one asset row. The `approachSun` lead is wide because the build takes a second
 * or more while a zoom crosses a decade of distance per second; loading still starts outside the
 * Solar System, so booting at Earth builds nothing. `gates` holds the disk at fade 0 until the model
 * commits. The request is the mixture input for the dust setting, built from stable tuning objects,
 * so an unchanged frame never reloads and a dust toggle reloads in place. Under v1 it is null:
 * nothing is built, and the slot commits at once so the gate does not hold v1's disk.
 */
export function fieldModelAssetRows(
  runtime: MilkyWayRuntime,
): readonly AssetWiringRow<unknown, unknown, MilkyWayAssetKey>[] {
  return [
    {
      key: 'milkyWayFieldModel',
      slot: runtime.fieldModelSlot,
      req: ({ settings }) => {
        const { field } = settings.milkyWay;
        return selectMilkyWayParts(settings.milkyWay).field
          ? fieldMixtureInputOf(runtime.fieldTuningFor(field.dust))
          : null;
      },
      demand: { near: { band: 'approachSun', edge: 'in', lead: 1000, release: 2000 } },
      priority: 92, // late: after the galaxy catalog (90); 88 is the black-hole LUT, 89 the dust mask
      gates: 'milkyWayDisk',
    },
  ];
}
