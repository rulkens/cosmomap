import type { FieldHostTuning } from '../host/@types/FieldHostTuning';
import type { FieldModelRow } from '../host/@types/FieldModelRow';
import { compiledFieldRenderers } from '../host/utils/compiledFieldRenderers';
import { encodeFieldComposites } from '../host/render/encodeFieldComposites';
import { FIELD_COMPONENT_FLOATS } from '../header/utils/packFieldUniforms';
import { fieldDrawable } from '../stages/utils/fieldDrawable';
import { fieldMixtureInputOf } from '../stages/utils/fieldMixtureInputOf';
import { releaseField } from '../stages/utils/releaseField';
import { syncField } from '../stages/utils/syncField';
import { encodeField } from '../utils/encodeField';
import { planField } from '../utils/planField';

const field: FieldModelRow<FieldHostTuning> = {
  slot: (host) => host.modelSlot,
  request: fieldMixtureInputOf,
  sync: (host, tuning, requestRender) => {
    host.map?.row.release(host);
    const { rig, field: state, modelSlot } = host;
    const sync = syncField(rig, state, tuning, modelSlot, requestRender);
    const model = state.committed?.model;
    return {
      ...sync,
      drawable: fieldDrawable(rig, state),
      windowPending: false,
      lightCount: model
        ? model.fieldPack.counts.emission + model.hiiPack.packed.length / FIELD_COMPONENT_FLOATS
        : 0,
      dustCount: model?.fieldPack.counts.dust ?? 0,
    };
  },
  plan: (host, tuning, targetIds, eye) => planField(host.field, tuning, targetIds, eye),
  encode: (encoder, host, args) => {
    encodeField(encoder, host.rig, host.field, compiledFieldRenderers(host), args);
    return false;
  },
  composite: (pass, composite, _host, plan, targets) => {
    encodeFieldComposites(plan, targets, (view) => composite(pass, view));
    return pass;
  },
  glow: () => {},
  release: (host) => {
    if (host.field.active) releaseField(host.rig, host.field);
  },
};

/**
 * Field's row, which every host has; Map's comes with its `MapPart`. A host draws one model a
 * frame and calls nothing else of the field, so a hidden model costs nothing. Pick a row with
 * `fieldModelRowOf`.
 */
export const FIELD_MODEL_ROW = field;
