import type { AssetWiringRow } from '../../../../@types/loading/AssetWiringRow';
import type { MilkyWayAssetKey } from '../../@types/MilkyWayAssetKey';
import { FIELD_MODEL_ROW } from './data/fieldModelRow.constants';
import { selectMilkyWayParts } from '../../state/milkyWay/selectors';
import type { MilkyWayRuntime } from '../../@types/MilkyWayRuntime';

/**
 * The field model's one asset row. It loads once the camera is far enough from the Sun for the
 * disk to start fading in (the `approachSun` edge, with lead), so a sky that never leaves the
 * Solar System never builds it; `gates` holds the disk at fade 0 until the model commits. The
 * request is the mixture input for the dust setting, built from the stable tuning objects, so equal under `sameRequest`: an unchanged
 * frame never reloads and a dust toggle reloads in place. Under v1 the request is 'v1': nothing is
 * built, and the slot commits at once so the gate does not hold v1's disk. Not null: the demand loop
 * reads a null `lastRequest()` as "never loaded" and would not reload it on the way back.
 */
export function fieldModelAssetRows(
  runtime: MilkyWayRuntime,
): readonly AssetWiringRow<unknown, unknown, MilkyWayAssetKey>[] {
  return [
    {
      key: 'milkyWayFieldModel',
      slot: FIELD_MODEL_ROW.slot(runtime.fieldHost),
      req: ({ settings }) => {
        const { field } = settings.milkyWay;
        return selectMilkyWayParts(settings.milkyWay).field
          ? FIELD_MODEL_ROW.request(runtime.fieldTuningFor(field.dust))
          : 'v1';
      },
      demand: { near: { band: 'approachSun', edge: 'in', lead: 1.5, release: 2.5 } },
      priority: 92, // late: after the galaxy catalog (90); 88 is the black-hole LUT, 89 the dust mask
      gates: 'milkyWayDisk',
    },
  ];
}
