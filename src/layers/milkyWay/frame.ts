import type { FrameContentPlanner } from '../../@types/engine/frame/FrameContentPlanner';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';
import type { FieldPlannerValue } from './field/host/@types/FieldPlannerValue';
import { reconcileMilkyWayCloud } from './cloud/utils/reconcileMilkyWayCloud';
import { milkyWayCamPosModel } from './cloud/render/milkyWayCamPosModel';
import { selectMilkyWayParts } from './state/milkyWay/selectors';
import { APP_FIELD_TARGET_IDS } from './field/data/appFieldTargetIds';
import { FIELD_MODELS } from './field/data/fieldModels.constants';
import { releaseGalaxyFieldHost } from './field/host/utils/releaseGalaxyFieldHost';
import { filmColourStrength } from '../../utils/film/filmColourStrength';

/**
 * the once-per-frame reconcile: while v1 is the renderer,
 * regenerate the cloud iff the live `starCount` disagrees with the buffers on
 * screen (see `reconcileMilkyWayCloud`), then sync the v2 field (allocate and
 * bake on its on edge, run its stage rows, free on its off edge) and plan its frame. The cloud
 * is not gated on `enabled` and reconciles before the passes, so re-enabling or switching v2 to
 * v1 regenerates at the current count before its first draw; under v2 nothing regenerates. The
 * field builds only once its model has committed: that asset row loads when the camera leaves
 * the Sun's neighbourhood (`fieldModelAssetRows`), since the CPU model and the ISM fluid rebuild
 * are the boot freeze on a phone at the home view. The value carries the one
 * `plan()` of the frame, at the anchor view's eye, so the compute and the
 * composite cannot disagree. The cloud regenerates
 * in a job that awaits its generation pipelines, and the field's ISM landing requests
 * its own frame; the field's compiles, noise bake and near-camera dust window and the cloud's
 * compiles vote `loading`.
 */
export function milkyWayPlanner(
  runtime: MilkyWayRuntime,
): Extract<FrameContentPlanner<FieldPlannerValue, 'milkyWayDisk'>, { scope: 'once' }> {
  return {
    name: 'milky-way',
    scope: 'once',
    fade: 'milkyWayDisk',
    hasDistanceBand: true,
    plan: (_snapshot, views, state) => {
      const settings = state.settings.milkyWay;
      const parts = selectMilkyWayParts(settings);
      if (parts.cloud) {
        reconcileMilkyWayCloud(runtime.cloudRenderer, runtime.cloud, settings.cloud.starCount);
      }
      const tuning = parts.field
        ? runtime.fieldTuningFor(settings.field.dust, filmColourStrength(state.settings.film))
        : null;
      const host = runtime.fieldHost;
      // Off releases; on, the one row that draws this tuning runs and no other.
      if (tuning === null) releaseGalaxyFieldHost(host);
      // A Sprites document draws as Field here.
      const model = tuning && (tuning.model === 'map' ? 'map' : 'field');
      const sync = tuning && FIELD_MODELS[model!].sync(host, tuning, runtime.requestRender);
      // Set by last frame's compute, which runs only while the disk is enabled and drawn.
      const windowBaking =
        settings.enabled &&
        tuning !== null &&
        tuning.render.dustWindow !== false &&
        sync!.windowPending;
      return {
        value:
          tuning === null || !sync!.drawable
            ? null
            : {
                tuning,
                model: model!,
                plan: FIELD_MODELS[model!].plan(
                  host,
                  tuning,
                  APP_FIELD_TARGET_IDS,
                  milkyWayCamPosModel(views[0]!.drawCamPos, runtime.fieldInverseModel),
                ),
              },
        awake: false,
        settling: false,
        // Held while the field compiles or bakes, so capture waits for the field.
        loading: (sync?.pending ?? false) || runtime.cloud.inFlight || windowBaking,
      };
    },
  };
}
