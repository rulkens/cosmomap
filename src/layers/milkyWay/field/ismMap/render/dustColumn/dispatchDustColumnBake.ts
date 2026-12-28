import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { DispatchFn } from '../../../../../../@types/rendering/DispatchFn';
import { textureView } from '../../../../../../services/gpu/resources/textureView';
import type { Resourced } from '../../../../../../@types/rendering/Resourced';
import type { DustColumnDef } from '../../@types/DustColumnDef';
import type { IsmMapDef } from '../../@types/IsmMapDef';
import {
  ISM_MAP_DUST_COLUMN_MIPS,
  ISM_MAP_DUST_COLUMN_SIZE,
} from '../../data/ismMapDustColumn.constants';
import { ismDustColumn } from '../../resident/utils/ismDustColumn';
import { ismTexture } from '../../resident/utils/ismTexture';
import { DUST_COLUMN_BAKE_LAYOUT } from './dustColumnBakeLayout';
import { DUST_COLUMN_MIP_LAYOUT } from './dustColumnMipLayout';

/** The packed map's dust column into the mipped world square. Reads the ring means, so record it after their pass has been submitted. */
export const dispatchDustColumnBake: DispatchFn<DustColumnDef, [ism: Resourced<IsmMapDef>]> = (
  pass,
  bake,
  ism,
) => {
  const { device, pipelines } = bake;
  const column = ismDustColumn(bake);
  const level = (mip: number): GPUTextureView =>
    textureView(column, { baseMipLevel: mip, mipLevelCount: 1 });

  pass.setPipeline(pipelines.dustColumnBake);
  pass.setBindGroup(
    0,
    bindGroup(device, DUST_COLUMN_BAKE_LAYOUT, {
      srcTex: ismTexture(ism, 'map'),
      smp: ism.resources.mapSampler,
      grid: ism.resources.mapGrid,
      ringMeans: ism.resources.ringMeans,
      dst: level(0),
    }),
  );
  pass.dispatchWorkgroups(ISM_MAP_DUST_COLUMN_SIZE / 16, ISM_MAP_DUST_COLUMN_SIZE / 16);

  pass.setPipeline(pipelines.dustColumnMip);
  for (let mip = 1; mip < ISM_MAP_DUST_COLUMN_MIPS; mip++) {
    pass.setBindGroup(
      0,
      bindGroup(device, DUST_COLUMN_MIP_LAYOUT, { finer: level(mip - 1), dst: level(mip) }),
    );
    const groups = Math.ceil((ISM_MAP_DUST_COLUMN_SIZE >> mip) / 16);
    pass.dispatchWorkgroups(groups, groups);
  }
};
