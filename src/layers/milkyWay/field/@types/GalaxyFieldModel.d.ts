import type { MapBrightnessPart } from '../mapModel/@types/MapBrightnessPart';
import type { MapDustInputs } from '../mapModel/@types/MapDustInputs';
import type { MapDustNumbers } from '../mapModel/@types/MapDustNumbers';
import type { DigVeilBudget } from '../placement/@types/DigVeilBudget';
import type { PlaceDustBudget } from '../placement/@types/PlaceDustBudget';
import type { DustHeaderLanes } from '../dust/@types/DustHeaderLanes';
import type { FieldSliceCounts } from './FieldSliceCounts';
import type { GalaxyLightMap } from '../lightGuide/@types/GalaxyLightMap';
import type { GalaxyFieldMixtureResult } from '../mixture/@types/GalaxyFieldMixtureResult';
import type { HiiSegment } from '../starFormation/@types/HiiSegment';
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
  /** The central galaxy's light read from a map, or null when its splats carry it. */
  readonly lightMap: GalaxyLightMap | null;
  /** What a Map galaxy's exposure is read from as the view moves; empty = exposed as is. */
  readonly brightness: readonly MapBrightnessPart[];
  readonly dustBudget: PlaceDustBudget | null;
  /** A measured galaxy shown as Map: what its dust network reads, and its dust layer's numbers. */
  readonly mapDust: MapDustInputs | null;
  readonly mapDustNumbers: MapDustNumbers | null;
  readonly digBudget: DigVeilBudget | null;
  readonly fieldPack: { readonly packed: Float32Array; readonly counts: FieldSliceCounts };
  readonly hiiPack: { readonly packed: Float32Array; readonly segments: readonly HiiSegment[] };
  readonly armForcing: IsmMapArmForcing;
  readonly fluidEvents: IsmMapFluidEvents;
};
