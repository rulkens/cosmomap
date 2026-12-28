import type { FrameContentPlanner } from '../../@types/engine/frame/FrameContentPlanner';
import type { MilkyWayRuntime } from './@types/MilkyWayRuntime';
import type { FieldPlannerValue } from './models/field/host/@types/FieldPlannerValue';
import { reconcileMilkyWayCloud } from './models/sprites/utils/reconcileMilkyWayCloud';
import { milkyWayCamPosModel } from './models/sprites/render/milkyWayCamPosModel';
import { selectMilkyWayParts } from './state/milkyWay/selectors';
import { APP_FIELD_TARGET_IDS } from './models/field/data/appFieldTargetIds';
import { FIELD_MODEL_ROW } from './models/field/data/fieldModelRow.constants';

/**
 * the once-per-frame reconcile: while v1 is the renderer,
 * regenerate the cloud iff the live `starCount` disagrees with the buffers on
 * screen (see `reconcileMilkyWayCloud`), then sync the v2 field (allocate and
 * bake on its on edge, run its stage rows) and plan its frame, or free it on
 * its off edge. The cloud is not gated on `enabled` and reconciles before the
 * passes, so re-enabling or switching v2 to v1 regenerates at the current count
 * before its first draw; under v2 nothing regenerates. The
 * field builds only once its model has committed: that asset row loads when the camera leaves
 * the Sun's neighbourhood (`fieldModelAssetRows`), since the CPU model and the ISM fluid rebuild
 * are the boot freeze on a phone at the home view. The value carries the one
 * `plan()` of the frame, at the anchor view's eye, so the compute and the
 * composite cannot disagree. The cloud regenerates
 * in a job that awaits its generation pipelines, and the field's ISM landing requests
 * its own frame; the field's compiles and noise bake and the cloud's compiles vote `loading`.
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
      const tuning = parts.field ? runtime.fieldTuningFor(settings.field.dust) : null;
      const host = runtime.fieldHost;
      let value: FieldPlannerValue = null;
      let pending = false;
      if (tuning === null) FIELD_MODEL_ROW.release(host);
      else {
        const sync = FIELD_MODEL_ROW.sync(host, tuning, runtime.requestRender);
        pending = sync.pending;
        if (sync.drawable) {
          const eye = milkyWayCamPosModel(views[0]!.drawCamPos);
          const plan = FIELD_MODEL_ROW.plan(host, tuning, APP_FIELD_TARGET_IDS, eye);
          value = { tuning, plan };
        }
      }
      return {
        value,
        awake: false,
        settling: false,
        // Held while the field compiles or bakes, so capture waits for the field.
        loading: pending || runtime.cloud.inFlight,
      };
    },
  };
}
