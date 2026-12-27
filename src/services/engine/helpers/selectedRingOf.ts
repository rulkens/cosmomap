import type { PassState } from '../../../@types/engine/frame/PassState';
import type { FrameView } from '../../../@types/engine/frame/FrameView';
import type { SelectedRing } from '../../../@types/engine/selection/SelectedRing';
import { selectionHaloOf } from './selectionHaloOf';
import { selectionRingRadiusPx } from './selectionRingRadiusPx';
import { liveBodyPosition } from '../camera/bodyFrame/liveBodyPosition';
import { sceneBodyStates } from '../frame/sceneBodyStates';
import { COSMO } from '../frame/slabs';
import {
  COSMO_RING_APPARENT_SCALE,
  NEAR0_RING_APPARENT_SCALE,
} from '../../../data/selection/selectionRingScales.constants';
import { SELECTION_STROKE_CSS_PX } from '../../../data/selection/selectionStrokeCssPx.constants';

/**
 * The selected subject's ring this frame, or null when its kind draws none. Both ring passes and
 * the label director read it, so the leader ends where the ring is drawn.
 */
export function selectedRingOf(state: PassState, ctx: FrameView): SelectedRing | null {
  const row = state.selectionRows.select;
  const halo = selectionHaloOf(row);
  if (halo === null) return null;
  // Bodies move with the sim clock, so their pick-time snapshot goes stale; any other row
  // (and a static body) resolves to null and keeps it.
  const worldPos = liveBodyPosition(row, sceneBodyStates(state, ctx)) ?? halo.worldPos;
  const { ringRadiusPx, apparentRadiusPx } = selectionRingRadiusPx(
    halo.radiusMpc,
    Math.hypot(
      worldPos[0] - ctx.drawCamPos[0],
      worldPos[1] - ctx.drawCamPos[1],
      worldPos[2] - ctx.drawCamPos[2],
    ),
    ctx.drawPxPerRad,
    state.settings.galaxyCatalogs.sizePx,
    halo.slab === COSMO ? COSMO_RING_APPARENT_SCALE : NEAR0_RING_APPARENT_SCALE,
  );
  return {
    worldPos,
    slab: halo.slab,
    ringRadiusPx,
    strokePx: SELECTION_STROKE_CSS_PX * ctx.dpr,
    apparentRadiusPx,
  };
}
