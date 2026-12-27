import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { compilePipeline } from '../../../../../../../packages/shared/src/services/gpu/pipelines/compilePipeline';
import type { JobFn } from '../../../../../../@types/rendering/JobFn';
import { ready } from '../../../../../../services/gpu/ready';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/dustPatches.wesl?static';
import { writeUniformBuffer } from '../../../../../../utils/gpu/writeUniformBuffer';
import type { DustPatchesBlocks } from '../../@types/DustPatchesBlocks';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import {
  DUST_PATCHES_BLOCK,
  DUST_PATCHES_DRAWN,
  DUST_PATCHES_KEPT,
  DUST_PATCHES_REGION,
  DUST_PATCHES_SLOT_STRIDE,
  DUST_PATCHES_SUBMIT_BLOCKS,
} from '../../data/dustPatches.constants';
import { DUST_PATCHES_LAYOUT } from '../layouts/dustPatchesLayout';

/**
 * Quilt `blocks` over `resources.targets` (`encodeFlow`) from the uploaded library, a few waves a
 * frame, into `resources.canvas` (`encodeDetail` reads it). One job at a time per renderer: the
 * buffers are shared.
 */
export const runDustPatches: JobFn<DustPatchesDef, [DustPatchesBlocks, number], void> = async (
  net,
  blocks,
  side,
) => {
  const { device, resources } = net;
  await Promise.all(
    Object.values(net.pipelines).map((spec) => compilePipeline(device, spec).promise),
  );
  const { pipelines } = ready(device, net)!;

  const width = side + 2 * DUST_PATCHES_BLOCK;
  const canvasBytes = width * width * 16;
  const largest = Math.max(...blocks.waves.map((wave) => wave.count));
  const buffers = {
    targets: resources.targets.current!,
    blocks: ensureBufferBytes(device, resources.blocks, blocks.data.byteLength),
    canvas: ensureBufferBytes(device, resources.canvas, canvasBytes),
    scratch: ensureBufferBytes(device, resources.scratch, largest * DUST_PATCHES_REGION * 16),
  };
  device.queue.writeBuffer(buffers.blocks, 0, blocks.data);
  device.queue.writeBuffer(buffers.canvas, 0, new Float32Array(4 * width * width).fill(-1));

  const nCentres = resources.centres.current!.size / 4;
  const paramsSize = SHADER.structs.DustPatchesParams.uniform.size;
  const group = bindGroup(device, DUST_PATCHES_LAYOUT, {
    params: { buffer: resources.params, size: paramsSize },
    cells: resources.cells.current!,
    galaxies: resources.galaxies.current!,
    centres: resources.centres.current!,
    ...buffers,
  });
  let encoder = device.createCommandEncoder({ label: 'galaxy:dustPatches' });
  let pass = encoder.beginComputePass({ label: 'galaxy:dustPatches' });
  let spent = 0;
  // One chunk stays queued behind the running one, so the GPU does not idle for the answer.
  let ahead: Promise<unknown> = Promise.resolve();
  for (const [i, wave] of blocks.waves.entries()) {
    writeUniformBuffer(
      device,
      resources.params,
      SHADER.structs.DustPatchesParams.uniform,
      {
        canvas: [width, width],
        first: wave.first,
        count: wave.count,
        nCentres,
      },
      i * DUST_PATCHES_SLOT_STRIDE,
    );
    const run = (pipeline: GPUComputePipeline, groups: number) => {
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group, [i * DUST_PATCHES_SLOT_STRIDE]);
      pass.dispatchWorkgroups(groups);
    };
    run(pipelines.coarse, Math.ceil((wave.count * 2 * DUST_PATCHES_DRAWN) / 64));
    run(pipelines.keep, Math.ceil((wave.count * DUST_PATCHES_KEPT) / 64));
    run(pipelines.full, Math.ceil((wave.count * DUST_PATCHES_KEPT * DUST_PATCHES_BLOCK) / 64));
    run(pipelines.choose, wave.count);
    run(pipelines.sample, Math.ceil((wave.count * DUST_PATCHES_BLOCK ** 2) / 64));
    run(pipelines.cut, wave.count);
    spent += wave.count;
    if (spent >= DUST_PATCHES_SUBMIT_BLOCKS && i < blocks.waves.length - 1) {
      pass.end();
      device.queue.submit([encoder.finish()]);
      const done = device.queue.onSubmittedWorkDone();
      await ahead;
      ahead = done;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      encoder = device.createCommandEncoder({ label: 'galaxy:dustPatches' });
      pass = encoder.beginComputePass({ label: 'galaxy:dustPatches' });
      spent = 0;
    }
  }
  pass.end();
  device.queue.submit([encoder.finish()]);
};
