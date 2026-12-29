import { createFadeController } from '../../animation/fadeController';
import {
  TRAIL_HIGHLIGHT_FADE_IN_MS,
  TRAIL_HIGHLIGHT_FADE_OUT_MS,
} from '../../../data/bodies/orbitTrailConstants';
import type { FadeController } from '../../../@types/animation/FadeController';
import type { TrailHighlightSubsystem } from '../../../@types/engine/subsystems/TrailHighlightSubsystem';

/**
 * One short fade per highlighted trail, so several can be fading out as the cursor sweeps across.
 * @note The controllers are private (no `FadeRegistry` wake), so `update` wakes the scheduler itself.
 */
export function createTrailHighlightSubsystem(deps: {
  readonly requestRender: () => void;
}): TrailHighlightSubsystem {
  const fades = new Map<number, FadeController>();

  return {
    id: 'trailHighlight',
    update(highlighted, nowMs) {
      for (const pickId of highlighted) {
        if (!fades.has(pickId)) fades.set(pickId, createFadeController(0, nowMs));
      }
      const blends = new Map<number, number>();
      for (const [pickId, fade] of fades) {
        const target = highlighted.includes(pickId) ? 1 : 0;
        if (fade.targetOf() !== target) {
          const ms = target === 1 ? TRAIL_HIGHLIGHT_FADE_IN_MS : TRAIL_HIGHLIGHT_FADE_OUT_MS;
          fade.fadeTo(target, ms, nowMs);
          deps.requestRender();
        }
        if (target === 0 && !fade.isAnimating(nowMs)) fades.delete(pickId);
        else blends.set(pickId, fade.currentOpacity(nowMs));
      }
      return blends;
    },
    isAwake: (nowMs) => [...fades.values()].some((fade) => fade.isAnimating(nowMs)),
    destroy: () => fades.clear(),
  };
}
