import type { AssetWiringRow } from '../../../@types/loading/AssetWiringRow';
import type { GalaxyModel } from '../models/@types/GalaxyModel';
import type { GalaxyModelName } from '../models/@types/GalaxyModelName';
import type { MilkyWaySettings } from './MilkyWaySettings';
import type { MilkyWayPickRenderer } from '../picking/@types/MilkyWayPickRenderer';
import type { ExtinctedUpsampleRenderer } from '../../../@types/rendering/ExtinctedUpsampleRenderer';
import type { UpsampleRenderer } from '../../../@types/rendering/UpsampleRenderer';

/**
 * The milkyWay Layer's whole runtime. Non-null throughout: `create` builds it all before
 * returning, which is what lets the passes read it without a null check.
 */
export type MilkyWayRuntime = {
  /** Each made at boot, small; only `milkyWayPlanner` syncs and releases them. */
  readonly models: Readonly<Record<GalaxyModelName, GalaxyModel<MilkyWaySettings>>>;
  /** What the Layer's asset row loads: the active model's CPU build. */
  readonly modelAsset: Pick<AssetWiringRow, 'slot' | 'req'>;
  readonly pickRenderer: MilkyWayPickRenderer;
  /** A model's targets composite through it where the dust drew a row: its full column dims them (spec R14). */
  readonly extinctedUpsampleRenderer: ExtinctedUpsampleRenderer;
  /** The same composite where the dust did not draw: a plain additive blit. */
  readonly upsampleRenderer: UpsampleRenderer;
  /** The disk's pick code; the pick impostor, label, emphasis and selection row all read it. */
  readonly pickCode: number;
};
