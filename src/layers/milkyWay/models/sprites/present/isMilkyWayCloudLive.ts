import type { FrameView } from '../../../../../@types/engine/frame/FrameView';
import type { PassState } from '../../../../../@types/engine/frame/PassState';
import { deriveMilkyWayAlpha } from '../../utils/deriveMilkyWayAlpha';
import { selectMilkyWayParts } from '../../../state/milkyWay/selectors';

/**
 * the ONE rule for "does the point cloud draw this
 * frame": its renderer part is on and its alpha is above 0. The aggregate
 * producer and the upsample consumer both gate on it, so the upsample never
 * composites an offscreen nobody wrote.
 */
export function isMilkyWayCloudLive(
  state: PassState,
  ctx: FrameView,
  fade: number,
  pickCode: number,
): boolean {
  return (
    selectMilkyWayParts(state.settings.milkyWay).cloud &&
    deriveMilkyWayAlpha(ctx, fade, pickCode) !== null
  );
}
