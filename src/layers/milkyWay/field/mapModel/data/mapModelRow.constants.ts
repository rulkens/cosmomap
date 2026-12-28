import { ready } from '../../../../../services/gpu/ready';
import { FIELD_COMPONENT_FLOATS } from '../../header/utils/packFieldUniforms';
import type { FieldModelRow } from '../../host/@types/FieldModelRow';
import type { GalaxyFieldHost } from '../../host/@types/GalaxyFieldHost';
import type { MapHostTuning } from '../../host/@types/MapHostTuning';
import { compiledFieldRenderers } from '../../host/utils/compiledFieldRenderers';
import { encodeMap } from '../frame/utils/encodeMap';
import { encodeMapComposites } from '../frame/utils/encodeMapComposites';
import { encodeMapStarGlow } from '../frame/utils/encodeMapStarGlow';
import { mapDrawable } from '../frame/utils/mapDrawable';
import { planMap } from '../frame/utils/planMap';
import { releaseMap } from '../utils/releaseMap';
import { syncMap } from '../utils/syncMap';

/** As `compiledFieldRenderers`, for Map: a committed model means its rig is there and compiled (`syncMap`). */
const mapRenderers = (host: GalaxyFieldHost) => {
  const { device } = host.rig.field;
  const map = host.rig.map.current!;
  return {
    ...compiledFieldRenderers(host),
    map: { draw: ready(device, map.draw)!, column: ready(device, map.column)! },
  };
};

/** Only a host holding a `MapPart` reaches this row, so `host.map` is there. */
export const MAP_MODEL_ROW: FieldModelRow<MapHostTuning> = {
  slot: (host) => host.map!.state.modelSlot,
  request: ({ galaxy, look }) => ({ galaxy, look }),
  sync: (host, tuning, requestRender) => {
    const { state, patches } = host.map!;
    // A finish dropped when Map was left is still owed.
    patches.resume();
    const sync = syncMap(host.rig, host.field, state, tuning, requestRender);
    const model = state.committed?.model;
    return {
      ...sync,
      drawable: mapDrawable(host),
      windowPending: tuning.render.dustWindow !== false && state.dustWindow.pending,
      lightCount: model
        ? model.halo.counts.emission + model.knots.packed.length / FIELD_COMPONENT_FLOATS
        : 0,
      // Map places no dust clouds.
      dustCount: null,
    };
  },
  plan: (host, _tuning, targetIds, eye) => planMap(host.map!.state, targetIds, eye),
  encode: (encoder, host, args) =>
    encodeMap(encoder, host.rig, host.map!.state, mapRenderers(host), args),
  composite: (pass, composite, host, plan, targets, sharpen, split) =>
    encodeMapComposites(
      pass,
      composite,
      plan,
      targets,
      host.map!.state,
      mapRenderers(host),
      sharpen,
      split,
    ),
  glow: (pass, host, plan, targets, bloomAbove, sharpen) =>
    encodeMapStarGlow(
      pass,
      plan,
      targets,
      host.map!.state,
      mapRenderers(host),
      bloomAbove,
      sharpen,
    ),
  release: releaseMap,
};
