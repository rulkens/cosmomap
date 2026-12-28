import type { FadeController } from '../../../../@types/animation/FadeController';
import type { FrameContentPlanner } from '../../../../@types/engine/frame/FrameContentPlanner';
import type { BodyRef } from '../../../../@types/engine/selection/BodyRef';
import type { SceneBodyId } from '../../../../@types/scene/SceneBodyId';
import { createFadeController } from '../../../../services/animation/fadeController';
import { isKind } from '../../../../utils/selection/isKind';
import { POLE_AXIS_HOVER_FADE_MS } from '../data/poleAxisHoverFadeMs.constants';
import type { PoleAxisFades } from '../@types/PoleAxisFades';

/**
 * Fades the hovered body's axis in and the ones the pointer left out, each on its own ramp, so
 * moving from one planet to the next crossfades. Votes `awake` while a ramp runs: hover wakes one
 * frame, and nothing else would draw the rest.
 */
export function poleAxisFadePlanner(): Extract<
  FrameContentPlanner<PoleAxisFades, 'poleAxes'>,
  { scope: 'once' }
> {
  const ramps = new Map<SceneBodyId, FadeController>();
  return {
    name: 'pole-axis-fades',
    scope: 'once',
    fade: 'poleAxes',
    plan({ nowMs }, _views, state, shown) {
      if (shown === 0) ramps.clear();
      const { hover } = state.selection;
      const hoveredId = shown > 0 && isKind<BodyRef>(hover, 'body') ? hover.id : null;
      if (hoveredId !== null && !ramps.has(hoveredId)) {
        ramps.set(hoveredId, createFadeController(0, nowMs));
      }

      const fades = new Map<SceneBodyId, number>();
      let awake = false;
      for (const [id, ramp] of ramps) {
        if (id === hoveredId) ramp.fadeTo(1, POLE_AXIS_HOVER_FADE_MS.in, nowMs);
        else ramp.fadeTo(0, POLE_AXIS_HOVER_FADE_MS.out, nowMs);
        const ramping = ramp.isAnimating(nowMs);
        const opacity = ramp.currentOpacity(nowMs);
        if (opacity === 0 && !ramping) ramps.delete(id);
        else fades.set(id, opacity);
        awake ||= ramping;
      }
      return { value: fades, awake, settling: false, loading: false };
    },
  };
}
