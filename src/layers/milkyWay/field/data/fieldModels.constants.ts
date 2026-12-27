import { ready } from '../../../../services/gpu/ready';
import type { GalaxyModelName } from '../../@types/GalaxyModelName';
import type { FieldModelRow } from '../host/@types/FieldModelRow';
import type { GalaxyFieldHost } from '../host/@types/GalaxyFieldHost';
import { encodeFieldComposites } from '../host/render/encodeFieldComposites';
import { encodeFieldStarGlow } from '../host/utils/encodeFieldStarGlow';
import { mapDrawable } from '../mapModel/utils/mapDrawable';
import { releaseMap } from '../mapModel/utils/releaseMap';
import { syncMap } from '../mapModel/utils/syncMap';
import { syncField } from '../stages/utils/syncField';
import { fieldDrawable } from '../stages/utils/fieldDrawable';
import { releaseField } from '../stages/utils/releaseField';
import { encodeField } from '../utils/encodeField';
import { planField } from '../utils/planField';
import { syncFieldModel } from '../host/utils/syncFieldModel';

/** The renderers a drawable host has compiled. */
const renderersOf = ({ rig, field }: GalaxyFieldHost) => {
  const { device } = rig.field;
  // A committed Map model means the rig is there and compiled (`syncMap`).
  const map = field.committed?.input.model === 'map' ? rig.map.current : null;
  return {
    field: ready(device, rig.field)!,
    ism: ready(device, rig.ism)!,
    map: map && { draw: ready(device, map.draw)!, column: ready(device, map.column)! },
  };
};

/** The calls both rows make while the stage rows draw them. */
const STAGED: Omit<FieldModelRow, 'sync'> = {
  plan: (host, tuning, targetIds, eye) => planField(host.field, tuning, targetIds, eye),
  encode: (encoder, host, args) =>
    encodeField(encoder, host.rig, host.field, renderersOf(host), args),
  composite: (pass, composite, host, plan, targets, sharpen, split) =>
    encodeFieldComposites(
      pass,
      composite,
      plan,
      targets,
      host.field,
      renderersOf(host),
      sharpen,
      split,
    ),
  glow: (pass, host, plan, targets, bloomAbove, sharpen) =>
    encodeFieldStarGlow(pass, plan, targets, host.field, renderersOf(host), bloomAbove, sharpen),
  release: (host) => {
    if (host.field.active) releaseField(host.rig, host.field);
  },
};

/**
 * The models a host draws with, one a frame; it calls nothing else of the field. A hidden model
 * is not called, so it costs nothing.
 */
export const FIELD_MODELS: Readonly<Record<Exclude<GalaxyModelName, 'sprites'>, FieldModelRow>> = {
  field: {
    ...STAGED,
    sync: (host, tuning, requestRender) => {
      releaseMap(host);
      const { rig, field, modelSlot } = host;
      const sync = syncField(rig, field, tuning, modelSlot, requestRender);
      return syncFieldModel(host, sync, fieldDrawable(rig, field));
    },
  },
  map: {
    ...STAGED,
    sync: (host, tuning, requestRender) => {
      const { rig, field, map, modelSlot } = host;
      // A finish dropped when Map was left is still owed.
      host.patches.resume();
      const sync = syncMap(rig, field, map, tuning, modelSlot, requestRender);
      // Map places no dust clouds.
      return { ...syncFieldModel(host, sync, mapDrawable(host)), dustCount: null };
    },
    release: (host) => {
      releaseMap(host);
      STAGED.release(host);
    },
  },
};
