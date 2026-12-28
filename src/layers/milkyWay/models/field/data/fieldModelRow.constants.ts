import { ready } from '../../../../../services/gpu/ready';
import type { FieldModelRow } from '../host/@types/FieldModelRow';
import { encodeFieldComposites } from '../host/render/encodeFieldComposites';
import { fieldDrawable } from '../stages/utils/fieldDrawable';
import { fieldMixtureInputOf } from '../stages/utils/fieldMixtureInputOf';
import { releaseField } from '../stages/utils/releaseField';
import { syncField } from '../stages/utils/syncField';
import { encodeField } from '../utils/encodeField';
import { planField } from '../utils/planField';

/** The field model's row. A host calls nothing else of the field, so another model can draw in its place. */
export const FIELD_MODEL_ROW: FieldModelRow = {
  slot: (host) => host.modelSlot,
  request: fieldMixtureInputOf,
  sync: ({ rig, field, modelSlot }, tuning, requestRender) => {
    const sync = syncField(rig, field, tuning, modelSlot, requestRender);
    return { ...sync, drawable: fieldDrawable(rig, field) };
  },
  plan: (host, tuning, targetIds, eye) => planField(host.field, tuning, targetIds, eye),
  encode: (encoder, { rig, field }, args) => {
    // Non-null: a drawable field has compiled both.
    const { device } = rig.field;
    const renderers = { field: ready(device, rig.field)!, ism: ready(device, rig.ism)! };
    encodeField(encoder, rig, field, renderers, args);
  },
  composite: encodeFieldComposites,
  release: ({ rig, field }) => {
    if (field.active) releaseField(rig, field);
  },
};
