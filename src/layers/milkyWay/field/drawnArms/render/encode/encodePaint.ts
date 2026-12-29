import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/drawnArms/paintPicture.wesl?static';
import { writeUniformBuffer } from '../../../../../../utils/gpu/writeUniformBuffer';
import type { DrawnArmsDef } from '../../@types/DrawnArmsDef';
import type { PackedPainting } from '../../@types/PackedPainting';
import { DRAWN_ARMS_RINGS } from '../../data/drawnArms.constants';
import { PAINT_PICTURE_LAYOUT } from '../layouts/paintPictureLayout';

/**
 * Paints a packed description over `side`² cells into `resources.picture`, eight channels a cell, as
 * `paintPicture.wesl` says. The buffers are shared, so submit before another painting is recorded.
 */
export const encodePaint: EncodeFn<DrawnArmsDef, [PackedPainting, number]> = (
  encoder,
  { device, resources, pipelines },
  packed,
  side,
) => {
  const upload = (slot: typeof resources.points, data: Float32Array<ArrayBuffer>) => {
    // a galaxy with no arm long enough still binds one record
    const buffer = ensureBufferBytes(device, slot, Math.max(data.byteLength, 48));
    device.queue.writeBuffer(buffer, 0, data);
    return buffer;
  };
  writeUniformBuffer(device, resources.params, SHADER.structs.PaintPictureParams.uniform, {
    ...packed.uniforms,
    side,
  });
  const group = bindGroup(device, PAINT_PICTURE_LAYOUT, {
    params: resources.params,
    points: upload(resources.points, packed.points),
    armList: upload(resources.armList, packed.arms),
    rings: upload(resources.rings, packed.rings),
    sums: ensureBufferBytes(device, resources.sums, side * side * 16),
    disc: ensureBufferBytes(device, resources.disc, side * side * 16),
    picture: ensureBufferBytes(device, resources.picture, side * side * 32),
    rowRings: ensureBufferBytes(device, resources.rowRings, side * DRAWN_ARMS_RINGS * 16),
    means: ensureBufferBytes(device, resources.means, 2 * DRAWN_ARMS_RINGS * 16),
  });
  const pass = encoder.beginComputePass({ label: 'galaxy:drawnArms' });
  pass.setBindGroup(0, group);
  const cells = Math.ceil(side / 8);
  const rows = Math.ceil(side / 16);
  const run = (pipeline: GPUComputePipeline, x: number, y = 1) => {
    pass.setPipeline(pipeline);
    pass.dispatchWorkgroups(x, y);
  };
  run(pipelines.arms, cells, cells);
  run(pipelines.ringRowsArms, rows);
  run(pipelines.ringMeansArms, 1);
  run(pipelines.light, cells, cells);
  run(pipelines.ringRowsDust, rows);
  run(pipelines.ringMeansDust, 1);
  run(pipelines.finish, cells, cells);
  pass.end();
};
