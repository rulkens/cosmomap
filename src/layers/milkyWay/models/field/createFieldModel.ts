import type { GalaxyFrame } from '../@types/GalaxyFrame';
import type { GalaxyView } from '../@types/GalaxyView';
import type { SplatTargetId } from '../../splats/@types/SplatTargetId';
import type { FieldModel } from './@types/FieldModel';
import { ready } from '../../../../services/gpu/ready';
import { createFieldModelSlot } from './model/utils/createFieldModelSlot';
import { createFieldRig } from './stages/utils/createFieldRig';
import { createFieldState } from './stages/utils/createFieldState';
import { destroyField } from './stages/utils/destroyField';
import { fieldDrawable } from './stages/utils/fieldDrawable';
import { releaseField } from './stages/utils/releaseField';
import { syncField } from './stages/utils/syncField';
import { encodeField } from './utils/encodeField';
import { encodeFieldComposites } from './utils/encodeFieldComposites';
import { fieldRenderTargetsOf } from './utils/fieldRenderTargetsOf';
import { planField } from './utils/planField';

/**
 * The analytic field: holds and compiles nothing until a sync asks. `targetIds` are the targets
 * the caller allocates; `onLanded` is called when a GPU build lands, `onModelLanded` when the
 * slot's model does.
 */
export function createFieldModel(
  device: GPUDevice,
  formats: Parameters<typeof createFieldRig>[1],
  options: {
    readonly targetIds: readonly SplatTargetId[];
    readonly onLanded: () => void;
    readonly onModelLanded: () => void;
  },
): FieldModel {
  const { targetIds, onLanded, onModelLanded } = options;
  const rig = createFieldRig(device, formats);
  const state = createFieldState(rig.ism, onLanded);
  const slot = createFieldModelSlot(onModelLanded);
  return {
    slot,
    rig,
    ismMap: () => state.ismCopy.current(),
    sync(tuning, eye) {
      const { pending, rebuilt } = syncField(rig, state, tuning, slot, onLanded);
      const field = ready(device, rig.field);
      const ism = ready(device, rig.ism);
      if (!fieldDrawable(rig, state) || field === null || ism === null) {
        return { pending, rebuilt, frame: null };
      }
      const plan = planField(state, tuning, targetIds, eye);
      const targetsOf = (view: GalaxyView) =>
        fieldRenderTargetsOf(view.targets, targetIds, tuning.render.debugViews.dust > 0);
      const frame: GalaxyFrame = {
        encode(encoder, view) {
          const writes = view.timestampWrites;
          const last = plan.encodes.at(-1);
          encodeField(
            encoder,
            rig,
            state,
            { field, ism },
            {
              tuning,
              plan,
              camera: view.camera,
              fade: view.fade,
              targets: targetsOf(view),
              timestampWrites: writes && ((id) => writes(id, id === last)),
            },
          );
        },
        composite: (_pass, view, add) => encodeFieldComposites(plan, targetsOf(view), add),
      };
      return { pending, rebuilt, frame };
    },
    release() {
      if (state.active) releaseField(rig, state);
    },
    destroy() {
      slot.cancel();
      destroyField(rig, state);
    },
  };
}
