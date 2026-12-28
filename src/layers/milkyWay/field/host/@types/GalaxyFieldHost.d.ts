import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { FieldRig } from '../../stages/@types/FieldRig';
import type { FieldState } from '../../stages/@types/FieldState';
import type { GalaxyFieldMixtureInput } from '../../mixture/@types/GalaxyFieldMixtureInput';
import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import type { MapPart } from './MapPart';

/** One galaxy on a device: the renderers, what Field holds, the slot its model lands in, and Map's part. */
export type GalaxyFieldHost = {
  readonly rig: FieldRig;
  readonly field: FieldState;
  readonly modelSlot: AssetSlot<FieldModelAsset | null, GalaxyFieldMixtureInput | 'v1'>;
  /** Null on a host made without Map, which no Map tuning may be handed to. */
  readonly map: MapPart | null;
};
