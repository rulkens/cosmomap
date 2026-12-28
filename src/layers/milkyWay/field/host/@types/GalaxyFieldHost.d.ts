import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { FieldRig } from '../../stages/@types/FieldRig';
import type { FieldState } from '../../stages/@types/FieldState';
import type { GalaxyFieldMixtureInput } from '../../mixture/@types/GalaxyFieldMixtureInput';
import type { FieldModelAsset } from '../../@types/FieldModelAsset';

/** One galaxy on a device: the renderers, what the field holds, and the slot its model lands in. */
export type GalaxyFieldHost = {
  readonly rig: FieldRig;
  readonly field: FieldState;
  /** Its request and value are null under v1, which has no field to model. */
  readonly modelSlot: AssetSlot<FieldModelAsset | null, GalaxyFieldMixtureInput | null>;
};
