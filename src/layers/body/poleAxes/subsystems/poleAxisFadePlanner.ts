import type { FrameContentPlanner } from '../../../../@types/engine/frame/FrameContentPlanner';
import type { BodyRef } from '../../../../@types/engine/selection/BodyRef';
import type { SceneBodyId } from '../../../../@types/scene/SceneBodyId';
import { stepFadeRamps } from '../../../../utils/animation/stepFadeRamps';
import { isKind } from '../../../../utils/selection/isKind';
import { POLE_AXIS_HOVER_FADE_MS } from '../data/poleAxisHoverFadeMs.constants';
import type { PoleAxisFades } from '../@types/PoleAxisFades';

/**
 * Fades in the axis of the body the pointer is on or dragging, and the ones it left out, each on its own ramp, so
 * moving from one planet to the next crossfades. Votes `awake` while a ramp runs: hover wakes one
 * frame, and nothing else would draw the rest.
 */
export function poleAxisFadePlanner(): Extract<
  FrameContentPlanner<PoleAxisFades>,
  { scope: 'once' }
> {
  let ramps: PoleAxisFades = new Map();
  return {
    name: 'pole-axis-fades',
    scope: 'once',
    plan({ nowMs }, _views, state) {
      const pointed = state.selection.held ?? state.selection.hover;
      const pointedId = isKind<BodyRef>(pointed, 'body') ? pointed.id : null;
      ramps = stepFadeRamps(
        ramps,
        pointedId === null ? [] : [pointedId],
        POLE_AXIS_HOVER_FADE_MS,
        nowMs,
      );
      const awake = [...ramps.values()].some(({ blend, to }) => blend !== to);
      return { value: ramps, awake, settling: false, loading: false };
    },
  };
}
