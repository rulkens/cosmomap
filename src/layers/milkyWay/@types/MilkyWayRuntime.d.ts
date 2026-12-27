import type { MilkyWayCloudGeneration } from '../cloud/@types/MilkyWayCloudGeneration';
import type { MilkyWayCloudRenderer } from '../cloud/@types/MilkyWayCloudRenderer';
import type { MilkyWayPickRenderer } from '../picking/@types/MilkyWayPickRenderer';
import type { ExtinctedUpsampleRenderer } from '../../../@types/rendering/ExtinctedUpsampleRenderer';
import type { UpsampleRenderer } from '../../../@types/rendering/UpsampleRenderer';
import type { GalaxyFieldHost } from '../field/host/@types/GalaxyFieldHost';
import type { GalaxyHostTuning } from '../field/host/@types/GalaxyHostTuning';

/**
 * The milkyWay Layer's whole runtime: the generated point cloud, its
 * two-pass renderer, the pick impostor, the extincted upsample (the aggregate
 * offscreen's and the field targets'), the v2 field's renderers and state and the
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
   * `milkyWayPlanner` syncs it; the demand loop loads its model slot, whose request and value are
   * null under v1.
   */
  readonly fieldHost: GalaxyFieldHost;
  /** The host tuning for a `dust` setting and colour strength: stable identity per value, so an unchanged frame re-tunes nothing. */
  readonly fieldTuningFor: (dust: boolean, colourStrength?: number) => GalaxyHostTuning;
  /** World to the field's disc frame: the cloud's model space, or a dev document's. */
  readonly fieldInverseModel: Float32Array;
  readonly requestRender: () => void;
  /** The disk's pick code; the pick impostor, label, emphasis and selection row all read it. */
  readonly pickCode: number;
};
