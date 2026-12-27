import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { Ready } from '../../../../../../@types/rendering/Ready';
import { resourcesFor } from '../../../../../../services/gpu/resources/resourcesFor';
import type { Resourced } from '../../../../../../@types/rendering/Resourced';
import type { DustColumnDef } from '../../@types/DustColumnDef';
import type { IsmMapDef } from '../../@types/IsmMapDef';
import { ISM_MAP_DUST_SHAPE_MIPS } from '../../data/ismMapDustShape.constants';
import { ismDustColumn } from '../../resident/utils/ismDustColumn';
import { ismDustShape } from '../../resident/utils/ismDustShape';
import { DUST_SHAPE_BAKE_LAYOUT } from './dustShapeBakeLayout';
import { DUST_SHAPE_MIP_LAYOUT } from './dustShapeMipLayout';

/**
 * The dust shape volume and its mips from the column square, so record it after that bake.
 * Takes the encoder, not a pass: each mip goes through a buffer copy.
 */
export function dispatchDustShapeBake(
  encoder: GPUCommandEncoder,
  bake: Ready<DustColumnDef>,
  ism: Resourced<IsmMapDef>,
  rMax: number,
  height: number,
  pcPerUnit: number,
  clumping: number,
): void {
  const { device, resources, pipelines } = bake;
  device.queue.writeBuffer(
    resources.dustShapeParams,
    0,
    new Float32Array([rMax, height, pcPerUnit, clumping]),
  );
  const shape = ismDustShape(bake);
  const { buffer } = resourcesFor(device, resources.dustShapeScratch, String(shape.width));
  const mipView = (mip: number): GPUTextureView =>
    shape.createView({ dimension: '2d-array', baseMipLevel: mip, mipLevelCount: 1 });
  for (let mip = 0; mip < ISM_MAP_DUST_SHAPE_MIPS; mip++) {
    const side = shape.width >> mip;
    const pass = encoder.beginComputePass({ label: 'galaxy:dustShapeBake' });
    pass.setPipeline(mip === 0 ? pipelines.dustShapeBake : pipelines.dustShapeMip);
    pass.setBindGroup(
      0,
      mip === 0
        ? bindGroup(device, DUST_SHAPE_BAKE_LAYOUT, {
            shape: resources.dustShapeParams,
            columnTex: ismDustColumn(bake),
            smp: ism.resources.mapSampler,
            packed: buffer,
          })
        : bindGroup(device, DUST_SHAPE_MIP_LAYOUT, {
            columnTex: ismDustColumn(bake),
            smp: ism.resources.mapSampler,
            finer: mipView(mip - 1),
            packed: buffer,
          }),
    );
    // Mip 0 takes four columns an invocation, the others two.
    pass.dispatchWorkgroups(Math.ceil(side / (mip === 0 ? 32 : 16)), Math.ceil(side / 8));
    pass.end();
    // Rows are four bytes a column, padded to the copy's 256-byte minimum.
    encoder.copyBufferToTexture(
      { buffer, bytesPerRow: Math.max(side * 4, 256), rowsPerImage: side },
      { texture: shape, mipLevel: mip },
      [side, side, shape.depthOrArrayLayers],
    );
  }
}
