import type { DigVeilBudget } from '../placement/@types/DigVeilBudget';
import type { PlaceDustBudget } from '../placement/@types/PlaceDustBudget';
import type { DustHeaderLanes } from '../../../splats/dust/@types/DustHeaderLanes';
import type { FieldSliceCounts } from '../../../splats/@types/FieldSliceCounts';
import type { GalaxyFieldMixtureResult } from '../mixture/@types/GalaxyFieldMixtureResult';
import type { HiiSegment } from '../../../splats/@types/HiiSegment';
import type { IsmMapArmForcing } from '../ismMap/@types/IsmMapArmForcing';
import type { IsmMapFluidEvents } from '../ismMap/@types/IsmMapFluidEvents';

/**
 * The analytic field's derived half as plain data: every value the stages and the planner read off
 * one mixture input. An output keeps its object identity until its own inputs
 * move, so stage keys comparing outputs with `Object.is` stay quiet across an unrelated edit.
 */
export type GalaxyFieldModel = {
  readonly centralField: GalaxyFieldMixtureResult;
  readonly dustHeaderLanes: DustHeaderLanes;
  readonly dustBudget: PlaceDustBudget | null;
  readonly digBudget: DigVeilBudget | null;
  readonly fieldPack: { readonly packed: Float32Array; readonly counts: FieldSliceCounts };
  readonly hiiPack: { readonly packed: Float32Array; readonly segments: readonly HiiSegment[] };
  readonly armForcing: IsmMapArmForcing;
  readonly fluidEvents: IsmMapFluidEvents;
};
