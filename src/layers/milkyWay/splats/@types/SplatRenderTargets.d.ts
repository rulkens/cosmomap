import type { DustTransmitTarget } from './DustTransmitTarget';
import type { SplatTarget } from './SplatTarget';
import type { AppSplatTargetId } from './AppSplatTargetId';

/**
 * Render targets the caller allocates and owns, one per `SplatTargetId`.
 * `dustView` is the debug JWST view's target and `extras` the background
 * extras'; the app has neither. Without `dustView` its pass never encodes, and
 * `extras` is planned only when the caller's target ids hold it.
 * `dustTransmit` follows the dust map's size and is written right after it.
 */
export type SplatRenderTargets = Readonly<Record<AppSplatTargetId, SplatTarget>> & {
  readonly dustTransmit: DustTransmitTarget;
  readonly extras?: SplatTarget;
  readonly dustView?: SplatTarget;
};
