import type { DustTransmitTarget } from './DustTransmitTarget';
import type { SplatTarget } from './SplatTarget';
import type { AppSplatTargetId } from './AppSplatTargetId';

/**
 * Render targets the HOST allocates and owns, one per `SplatTargetId`.
 * `dustView` is the debug JWST view's target, `extras` the background
 * extras'; the app has neither. Absent, `dustView`'s pass never encodes and
 * `extras` is never planned (the target ids it plans with). `dustTransmit`
 * follows the dust map's size and is written right after it.
 */
export type SplatRenderTargets = Readonly<Record<AppSplatTargetId, SplatTarget>> & {
  readonly dustTransmit: DustTransmitTarget;
  readonly extras?: SplatTarget;
  readonly dustView?: SplatTarget;
};
