import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { compilePipeline } from '../../../../../../packages/shared/src/services/gpu/pipelines/compilePipeline';
import type { JobFn } from '../../../../../@types/rendering/JobFn';
import { ready } from '../../../../../services/gpu/ready';
import SHADER from '../../../../../services/gpu/shaders/milkyWay/field/youngClumpBake.wesl?static';
import { writeUniformBuffer } from '../../../../../utils/gpu/writeUniformBuffer';
import type { YoungClumpBakeDef } from '../../mapModel/@types/YoungClumpBakeDef';
import type { YoungClumpField } from '../../@types/YoungClumpField';
import type { YoungClumpMaps } from '../../@types/YoungClumpMaps';
import { STAR_BLOCK_SLOPES } from '../../data/starBlock.constants';
import {
  YOUNG_CLUMP_COLUMN_RANGE,
  YOUNG_CLUMP_DEPTH,
  YOUNG_CLUMP_FIELD_RANGE,
  YOUNG_CLUMP_MIPS,
  YOUNG_CLUMP_SIDE,
} from '../../data/youngClump.constants';
import { YOUNG_CLUMP_BAKE_LAYOUTS } from '../layouts/youngClumpBakeLayouts';

/**
 * Bakes both textures from the CPU's field. Small submits, each waited for, so
 * that a frame never queues behind more than one of them.
 */
export const bakeYoungClump: JobFn<
  YoungClumpBakeDef,
  [YoungClumpField, YoungClumpMaps],
  void
> = async (renderer, { field, weights }, maps) => {
  const { device, resources } = renderer;
  await Promise.all(
    Object.values(renderer.pipelines).map((spec) => compilePipeline(device, spec).promise),
  );
  const { pipelines } = ready(device, renderer)!;
  const { queue } = device;
  queue.writeBuffer(resources.field, 0, field);
  queue.writeBuffer(resources.weights, 0, weights);
  const params = SHADER.structs.YoungClumpBakeParams.uniform;
  const set = (side: number, planes: number, column = 0, range = 0) =>
    writeUniformBuffer(device, resources.params, params, { side, planes, column, range, mean: 0 });

  const dispatch = (
    encoder: GPUCommandEncoder,
    entry: keyof typeof YOUNG_CLUMP_BAKE_LAYOUTS,
    group: GPUBindGroup,
    groups: readonly [number, number, number],
  ) => {
    const pass = encoder.beginComputePass({ label: `galaxy:youngClumpBake:${entry}` });
    pass.setPipeline(pipelines[entry]);
    pass.setBindGroup(0, group);
    pass.dispatchWorkgroups(...groups);
    pass.end();
  };
  const submit = async (record: (encoder: GPUCommandEncoder) => void) => {
    const encoder = device.createCommandEncoder({ label: 'galaxy:youngClumpBake' });
    record(encoder);
    queue.submit([encoder.finish()]);
    await queue.onSubmittedWorkDone();
  };

  const eighth = YOUNG_CLUMP_SIDE / 8;
  for (let column = 0; column < STAR_BLOCK_SLOPES; column++) {
    set(YOUNG_CLUMP_SIDE, YOUNG_CLUMP_DEPTH, column);
    await submit((encoder) => {
      dispatch(
        encoder,
        'shiftAlong',
        bindGroup(device, YOUNG_CLUMP_BAKE_LAYOUTS.shiftAlong, {
          params: resources.params,
          src: resources.field,
          dst: resources.alongX,
          weights: resources.weights,
        }),
        [eighth, eighth, YOUNG_CLUMP_DEPTH],
      );
      dispatch(
        encoder,
        'shiftDown',
        bindGroup(device, YOUNG_CLUMP_BAKE_LAYOUTS.shiftDown, {
          params: resources.params,
          src: resources.alongX,
          dst: resources.columns,
        }),
        [eighth, eighth, STAR_BLOCK_SLOPES],
      );
    });
  }

  const columns = [
    resources.columns,
    resources.column1,
    resources.column2,
    resources.column3,
    resources.column4,
  ];
  const planesOf = (mip: number) => (STAR_BLOCK_SLOPES >> mip) * STAR_BLOCK_SLOPES;
  for (let mip = 1; mip < YOUNG_CLUMP_MIPS; mip++) {
    const side = YOUNG_CLUMP_SIDE >> mip;
    set(side, planesOf(mip));
    await submit((encoder) =>
      dispatch(
        encoder,
        'halve',
        bindGroup(device, YOUNG_CLUMP_BAKE_LAYOUTS.halve, {
          params: resources.params,
          src: columns[mip - 1]!,
          dst: columns[mip]!,
        }),
        [side / 8, side / 8, planesOf(mip)],
      ),
    );
  }

  const textures = [
    {
      src: resources.field,
      texture: maps.field,
      mipLevel: 0,
      side: YOUNG_CLUMP_SIDE,
      planes: YOUNG_CLUMP_DEPTH,
      range: YOUNG_CLUMP_FIELD_RANGE,
    },
    ...columns.map((src, mipLevel) => ({
      src,
      texture: maps.columns,
      mipLevel,
      side: YOUNG_CLUMP_SIDE >> mipLevel,
      planes: planesOf(mipLevel),
      range: YOUNG_CLUMP_COLUMN_RANGE,
    })),
  ];
  for (const { src, texture, mipLevel, side, planes, range } of textures) {
    set(side, planes, 0, range);
    await submit((encoder) => {
      dispatch(
        encoder,
        'sumPlanes',
        bindGroup(device, YOUNG_CLUMP_BAKE_LAYOUTS.sumPlanes, {
          params: resources.params,
          src,
          dst: resources.planeMeans,
        }),
        [planes, 1, 1],
      );
      dispatch(
        encoder,
        'total',
        bindGroup(device, YOUNG_CLUMP_BAKE_LAYOUTS.total, {
          params: resources.params,
          src: resources.planeMeans,
          dst: resources.mean,
        }),
        [1, 1, 1],
      );
      encoder.copyBufferToBuffer(
        resources.mean,
        0,
        resources.params,
        params.fields.mean!.offset,
        4,
      );
      dispatch(
        encoder,
        'encode',
        bindGroup(device, YOUNG_CLUMP_BAKE_LAYOUTS.encode, {
          params: resources.params,
          src,
          stored: resources.stored,
        }),
        [Math.ceil(side / 32), side / 8, planes],
      );
      encoder.copyBufferToTexture(
        { buffer: resources.stored, bytesPerRow: 256, rowsPerImage: side },
        { texture, mipLevel },
        [side, side, planes],
      );
    });
  }
};
