import type { MilkyWayCloudGeneration } from '../models/sprites/@types/MilkyWayCloudGeneration';
import type { MilkyWayCloudRenderer } from '../models/sprites/@types/MilkyWayCloudRenderer';
import type { MilkyWayPickRenderer } from '../picking/@types/MilkyWayPickRenderer';
import type { ExtinctedUpsampleRenderer } from '../../../@types/rendering/ExtinctedUpsampleRenderer';
import type { UpsampleRenderer } from '../../../@types/rendering/UpsampleRenderer';
import type { GalaxyFieldHost } from '../models/field/host/@types/GalaxyFieldHost';
import type { FieldHostTuning } from '../models/field/host/@types/FieldHostTuning';

/**
 * The milkyWay Layer's whole runtime: the generated point cloud, its
 * two-pass renderer, the pick impostor, the extincted upsample (the aggregate
 * offscreen's and the field targets'), the v2 field's host and the
 * disk's pick code. Non-null throughout —
 * `create` builds them all before returning, which is what lets the passes
 * read them without a null check; the slot itself holds its host lazily.
 */
export type MilkyWayRuntime = {
  readonly cloud: MilkyWayCloudGeneration;
  readonly cloudRenderer: MilkyWayCloudRenderer;
  readonly pickRenderer: MilkyWayPickRenderer;
  /** Both glows composite through it where the dust drew a row: its full column dims them (spec R14). */
  readonly extinctedUpsampleRenderer: ExtinctedUpsampleRenderer;
  /** The same composite where the dust did not draw: a plain additive blit. */
  readonly upsampleRenderer: UpsampleRenderer;
  /**
   * The v2 field: made at boot, small, compiling nothing until the field part turns on. Only
   * `milkyWayPlanner` syncs it, and the field's passes read the planner's value instead; the
   * demand loop loads its model slot.
   */
  readonly fieldHost: GalaxyFieldHost;
  /** The host tuning for a `dust` setting: stable identity per value, so an unchanged frame re-tunes nothing. */
  readonly fieldTuningFor: (dust: boolean) => FieldHostTuning;
  readonly requestRender: () => void;
  /** The disk's pick code; the pick impostor, label, emphasis and selection row all read it. */
  readonly pickCode: number;
};
