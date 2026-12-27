import { ready } from '../../../../services/gpu/ready';
import type { FieldHostTuning } from '../host/@types/FieldHostTuning';
import type { FieldModelRow } from '../host/@types/FieldModelRow';
import type { GalaxyFieldHost } from '../host/@types/GalaxyFieldHost';
import type { MapHostTuning } from '../host/@types/MapHostTuning';
import { encodeFieldComposites } from '../host/render/encodeFieldComposites';
import { FIELD_COMPONENT_FLOATS } from '../header/utils/packFieldUniforms';
import { encodeMap } from '../mapModel/frame/utils/encodeMap';
import { encodeMapComposites } from '../mapModel/frame/utils/encodeMapComposites';
import { encodeMapStarGlow } from '../mapModel/frame/utils/encodeMapStarGlow';
import { mapDrawable } from '../mapModel/frame/utils/mapDrawable';
import { planMap } from '../mapModel/frame/utils/planMap';
import { releaseMap } from '../mapModel/utils/releaseMap';
import { syncMap } from '../mapModel/utils/syncMap';
import { fieldDrawable } from '../stages/utils/fieldDrawable';
import { fieldMixtureInputOf } from '../stages/utils/fieldMixtureInputOf';
import { releaseField } from '../stages/utils/releaseField';
import { syncField } from '../stages/utils/syncField';
import { encodeField } from '../utils/encodeField';
import { planField } from '../utils/planField';

/** The renderers a drawable Field has compiled. */
const fieldRenderers = ({ rig }: GalaxyFieldHost) => {
  const { device } = rig.field;
  return { field: ready(device, rig.field)!, ism: ready(device, rig.ism)! };
};

/** As `fieldRenderers`, for Map: a committed model means its rig is there and compiled (`syncMap`). */
const mapRenderers = (host: GalaxyFieldHost) => {
  const { device } = host.rig.field;
  const map = host.rig.map.current!;
  return {
    ...fieldRenderers(host),
    map: { draw: ready(device, map.draw)!, column: ready(device, map.column)! },
  };
};

const releaseStaged = (host: GalaxyFieldHost): void => {
  if (host.field.active) releaseField(host.rig, host.field);
};

const field: FieldModelRow<FieldHostTuning> = {
  slot: (host) => host.modelSlot,
  request: fieldMixtureInputOf,
  sync: (host, tuning, requestRender) => {
    releaseMap(host);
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
    encodeField(encoder, host.rig, host.field, fieldRenderers(host), args);
    return false;
  },
  composite: (pass, composite, _host, plan, targets) => {
    encodeFieldComposites(plan, targets, (view) => composite(pass, view));
    return pass;
  },
  glow: () => {},
  release: releaseStaged,
};

const map: FieldModelRow<MapHostTuning> = {
  slot: (host) => host.map.modelSlot,
  request: ({ galaxy, look }) => ({ galaxy, look }),
  sync: (host, tuning, requestRender) => {
    // A finish dropped when Map was left is still owed.
    host.patches.resume();
    const sync = syncMap(host.rig, host.field, host.map, tuning, requestRender);
    const model = host.map.committed?.model;
    return {
      ...sync,
      drawable: mapDrawable(host),
      windowPending: tuning.render.dustWindow !== false && host.map.dustWindow.pending,
      lightCount: model
        ? model.halo.counts.emission + model.knots.packed.length / FIELD_COMPONENT_FLOATS
        : 0,
      // Map places no dust clouds.
      dustCount: null,
    };
  },
  plan: (host, _tuning, targetIds, eye) => planMap(host.map, targetIds, eye),
  encode: (encoder, host, args) => encodeMap(encoder, host.rig, host.map, mapRenderers(host), args),
  composite: (pass, composite, host, plan, targets, sharpen, split) =>
    encodeMapComposites(
      pass,
      composite,
      plan,
      targets,
      host.map,
      mapRenderers(host),
      sharpen,
      split,
    ),
  glow: (pass, host, plan, targets, bloomAbove, sharpen) =>
    encodeMapStarGlow(pass, plan, targets, host.map, mapRenderers(host), bloomAbove, sharpen),
  release: (host) => {
    releaseMap(host);
    releaseStaged(host);
  },
};

/**
 * The models a host draws with, one a frame; it calls nothing else of the field. A hidden model
 * is not called, so it costs nothing. Pick a row with `fieldModelRowOf`.
 */
export const FIELD_MODELS = { field, map } as const;
