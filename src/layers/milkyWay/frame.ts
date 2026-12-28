import type { FrameContentPlanner } from '../../@types/engine/frame/FrameContentPlanner';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';
import type { GalaxyFrame } from './models/@types/GalaxyFrame';
import { milkyWayCamPosModel } from './models/utils/milkyWayCamPosModel';
import { selectGalaxyModelName } from './state/milkyWay/selectors';

/**
 * The once-per-frame sync: the active model builds what is missing, the others let go of theirs.
 * Not gated on `enabled`, and ahead of the passes, so re-enabling or switching models starts the
 * build before the first draw. The value carries the frame's one `GalaxyFrame`, synced at the
 * anchor view's eye, so the encode and the composite cannot disagree. A model's builds vote
 * `loading`, so capture waits for them.
 */
export function milkyWayPlanner(
  runtime: MilkyWayRuntime,
): Extract<FrameContentPlanner<GalaxyFrame | null, 'milkyWayDisk'>, { scope: 'once' }> {
  return {
    name: 'milky-way',
    scope: 'once',
    fade: 'milkyWayDisk',
    hasDistanceBand: true,
    plan: (_snapshot, views, state) => {
      const settings = state.settings.milkyWay;
      const active = runtime.models[selectGalaxyModelName(settings)];
      for (const model of Object.values(runtime.models)) if (model !== active) model.release();
      const eye = milkyWayCamPosModel(views[0]!.drawCamPos);
      const { pending, frame } = active.sync(settings, eye);
      return { value: frame, awake: false, settling: false, loading: pending };
    },
  };
}
