import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { DispatchFn } from '../../../../../../@types/rendering/DispatchFn';
import { resourcesFor } from '../../../../../../services/gpu/resources/resourcesFor';
import { DISC_END_FALL, DUST_SCALE_RATIO } from '../../../lightGuide/data/lightMap.constants';
import type { DiscEnd } from '../../../lightGuide/@types/DiscEnd';
import type { MapLook } from '../../../../document/@types/look/MapLook';
import WRITE from '../../../../../../services/gpu/shaders/milkyWay/dustNet/dustNetWrite.wesl?static';
import { writeUniformBuffer } from '../../../../../../utils/gpu/writeUniformBuffer';
import { ISM_MAP_AZ } from '../../../ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../../ismMap/data/ismMapRings';
import type { DustNetWritable } from '../../@types/DustNetWritable';
import type { DustNetDef } from '../../@types/DustNetDef';
import { DUST_NET_WRITE_LAYOUT } from '../layouts/dustNetWriteLayout';

/** Overwrites the ISM map with a finished build, under the look's live dust controls. */
export const dispatchDustNetWrite: DispatchFn<
  DustNetDef,
  [DustNetWritable, GPUTextureView, MapLook, DiscEnd]
> = (pass, net, built, map, look, end) => {
  const { device, resources, pipelines } = net;
  const { column, guide } = resourcesFor(device, resources.results, built.slot);
  writeUniformBuffer(device, resources.writeParams, WRITE.structs.DustWriteParams.uniform, {
    ringStart: built.ringStart,
    ringStep: built.ringStep,
    span: built.span,
    detail: look.network ? look.dustDetail : 0,
    contrast: look.dustContrast,
    guideAz: built.az,
    guideRings: built.rings,
    endFrom: end.from,
    // f32 has no infinity to write; this is one for radii of order 1.
    endScale: Math.min(end.scale, 1e6),
    endFall: DISC_END_FALL,
    scaleRatio: DUST_SCALE_RATIO,
  });
  pass.setPipeline(pipelines.write);
  pass.setBindGroup(
    0,
    bindGroup(device, DUST_NET_WRITE_LAYOUT, {
      settings: resources.writeParams,
      column,
      guide,
      outMap: map,
    }),
  );
  pass.dispatchWorkgroups(ISM_MAP_AZ / 8, ISM_MAP_RINGS / 8);
};
