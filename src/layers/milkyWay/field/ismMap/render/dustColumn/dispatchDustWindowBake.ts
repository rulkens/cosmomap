import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { Ready } from '../../../../../../@types/rendering/Ready';
import type { Resourced } from '../../../../../../@types/rendering/Resourced';
import type { DustColumnDef } from '../../@types/DustColumnDef';
import type { IsmMapDef } from '../../@types/IsmMapDef';
import { ISM_MAP_DUST_WINDOW_MIPS } from '../../data/ismMapDustWindow.constants';
import { ismDustColumn } from '../../resident/utils/ismDustColumn';
import { ismDustShape } from '../../resident/utils/ismDustShape';
import { ismDustWindow } from '../../resident/utils/ismDustWindow';
import { textureView } from '../../../../../../services/gpu/resources/textureView';
import { DUST_WINDOW_BAKE_LAYOUT } from './dustWindowBakeLayout';
import { DUST_WINDOW_MIP_LAYOUT } from './dustWindowMipLayout';

/** Bakes the named window tiles and their mips; the column and shape volume must be baked. */
export function dispatchDustWindowBake(
  encoder: GPUCommandEncoder,
  baker: Ready<DustColumnDef>,
  ism: Resourced<IsmMapDef>,
  tiles: readonly { readonly x: number; readonly z: number }[],
  bake: {
    readonly rMax: number;
    readonly height: number;
    readonly cell: number;
    readonly levelStep: number;
    readonly pcPerUnit: number;
  },
): void {
  const { device, resources, pipelines } = baker;
  const { rMax, height, cell, levelStep, pcPerUnit } = bake;
  device.queue.writeBuffer(
    resources.dustWindowParams,
    0,
    new Float32Array([rMax, height, cell, levelStep, pcPerUnit, 0, 0, 0]),
  );
  device.queue.writeBuffer(
    resources.dustWindowTiles,
    0,
    new Int32Array(tiles.flatMap(({ x, z }) => [x, z])),
  );
  const window = ismDustWindow(baker);
  const list = { buffer: resources.dustWindowTiles, size: tiles.length * 8 };
  const view = (mip: number): GPUTextureView =>
    window.createView({ baseMipLevel: mip, mipLevelCount: 1 });
  for (let mip = 0; mip < ISM_MAP_DUST_WINDOW_MIPS; mip++) {
    // One pass each: a mip reads what the last pass wrote.
    const pass = encoder.beginComputePass({ label: 'galaxy:dustWindowBake' });
    pass.setPipeline(mip === 0 ? pipelines.dustWindowBake : pipelines.dustWindowMip);
    pass.setBindGroup(
      0,
      mip === 0
        ? bindGroup(device, DUST_WINDOW_BAKE_LAYOUT, {
            bake: resources.dustWindowParams,
            columnTex: ismDustColumn(baker),
            smp: ism.resources.mapSampler,
            shapeTex: textureView(ismDustShape(baker), { dimension: '2d-array' }),
            tiles: list,
            dst: view(0),
          })
        : bindGroup(device, DUST_WINDOW_MIP_LAYOUT, {
            tiles: list,
            dst: view(mip),
            finer: view(mip - 1),
          }),
    );
    // A tile is 4x4 workgroups of 4x4 columns at mip 0.
    pass.dispatchWorkgroups(4 >> mip, 4 >> mip, tiles.length);
    pass.end();
  }
}
