import { FIELD_COMPONENT_FLOATS } from '../../header/utils/packFieldUniforms';
import type { FieldSyncResult } from '../../stages/@types/FieldSyncResult';
import type { FieldModelSync } from '../@types/FieldModelSync';
import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';

/** What a host shows of one model's sync, `drawable` being that model's own question. */
export function syncFieldModel(
  host: GalaxyFieldHost,
  sync: FieldSyncResult,
  drawable: boolean,
): FieldModelSync {
  const model = host.field.committed?.model;
  return {
    ...sync,
    drawable,
    windowPending: host.field.dustWindow.pending,
    lightCount: model
      ? model.fieldPack.counts.emission + model.hiiPack.packed.length / FIELD_COMPONENT_FLOATS
      : 0,
    dustCount: model?.fieldPack.counts.dust ?? 0,
  };
}
