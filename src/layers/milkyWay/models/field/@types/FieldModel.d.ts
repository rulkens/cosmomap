import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';
import type { GalaxyIsmMap } from '../../../../../@types/galaxy/GalaxyIsmMap';
import type { GalaxyModel } from '../../@types/GalaxyModel';
import type { GalaxyFieldMixtureInput } from '../mixture/@types/GalaxyFieldMixtureInput';
import type { FieldRig } from '../stages/@types/FieldRig';
import type { FieldModelAsset } from './FieldModelAsset';
import type { FieldModelSync } from './FieldModelSync';
import type { FieldModelTuning } from './FieldModelTuning';

/** The field as a `GalaxyModel`, plus what its asset row and the workbench reach into it for. */
export type FieldModel = Omit<GalaxyModel<FieldModelTuning>, 'sync'> & {
  sync(tuning: FieldModelTuning, eye: Readonly<Vec3>): FieldModelSync;
  /** Where the CPU model lands; its owner loads it. An 'off' request commits null without building. */
  readonly slot: AssetSlot<FieldModelAsset | null, GalaxyFieldMixtureInput | 'off'>;
  readonly rig: FieldRig;
  /** The CPU copy of the ISM map; null until its first readback lands or while its grid moves. */
  ismMap(): GalaxyIsmMap | null;
};
