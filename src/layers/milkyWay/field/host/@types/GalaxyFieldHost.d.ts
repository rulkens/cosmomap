import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { FieldRig } from '../../stages/@types/FieldRig';
import type { FieldState } from '../../stages/@types/FieldState';
import type { GalaxyFieldMixtureInput } from '../../mixture/@types/GalaxyFieldMixtureInput';
import type { MapState } from '../../mapModel/@types/MapState';
import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import type { PatchGenerator } from '../../dustPatches/@types/PatchGenerator';

/** One galaxy on a device: the renderers, what Field and Map hold, and the slot Field's model lands in. */
export type GalaxyFieldHost = {
  readonly rig: FieldRig;
  readonly field: FieldState;
  readonly map: MapState;
  readonly modelSlot: AssetSlot<FieldModelAsset | null, GalaxyFieldMixtureInput | 'v1'>;
  readonly patches: PatchGenerator;
};
