import { bindGroup } from '../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { ensureBufferBytes } from '../../../../src/services/gpu/resources/ensureBufferBytes';
import QUILT from '../../../../src/services/gpu/shaders/milkyWay/dustPatches/dustPatches.wesl?static';
import type { DustPatchesBlocks } from '../../../../src/layers/milkyWay/field/dustPatches/@types/DustPatchesBlocks';
import type { DustPatchesRenderer } from '../../../../src/layers/milkyWay/field/dustPatches/@types/DustPatchesRenderer';
import {
  DUST_PATCHES_BLOCK,
  DUST_PATCHES_REGION,
  DUST_PATCHES_SLOT_STRIDE,
} from '../../../../src/layers/milkyWay/field/dustPatches/data/dustPatches.constants';
import { encodeAmounts } from '../../../../src/layers/milkyWay/field/dustPatches/render/encode/encodeAmounts';
import { encodeDetail } from '../../../../src/layers/milkyWay/field/dustPatches/render/encode/encodeDetail';
import { encodeLight } from '../../../../src/layers/milkyWay/field/dustPatches/render/encode/encodeLight';
import { DUST_PATCHES_LAYOUT } from '../../../../src/layers/milkyWay/field/dustPatches/render/layouts/dustPatchesLayout';
import { createDustPatchesRenderer } from '../../../../src/layers/milkyWay/field/dustPatches/render/dustPatchesRenderer';
import { setBufferData } from '../../../../src/services/gpu/resources/setBufferData';
import { compilePipeline } from '../../../../packages/shared/src/services/gpu/pipelines/compilePipeline';
import { ready } from '../../../../src/services/gpu/ready';
import { readbackThroughStaging } from '../../../../src/services/gpu/resources/readbackThroughStaging';
import SHADER from '../../../../src/services/gpu/shaders/milkyWay/dustPatches/flow.wesl?static';
import { writeUniformBuffer } from '../../../../src/utils/gpu/writeUniformBuffer';
import { encodeFlow } from '../../../../src/layers/milkyWay/field/dustPatches/render/encode/encodeFlow';
import { referenceCase, referenceInput } from './referenceCase';

/** The quilt with the picks given: `runDustPatches` without its search. */
function paste(net: DustPatchesRenderer, blocks: DustPatchesBlocks, side: number): void {
  const { device, resources } = net;
  const width = side + 2 * DUST_PATCHES_BLOCK;
  const largest = Math.max(...blocks.waves.map((wave) => wave.count));
  const buffers = {
    targets: resources.targets.current!,
    blocks: ensureBufferBytes(device, resources.blocks, blocks.data.byteLength),
    canvas: ensureBufferBytes(device, resources.canvas, width * width * 16),
    scratch: ensureBufferBytes(device, resources.scratch, largest * DUST_PATCHES_REGION * 16),
  };
  device.queue.writeBuffer(buffers.blocks, 0, blocks.data);
  device.queue.writeBuffer(buffers.canvas, 0, new Float32Array(4 * width * width).fill(-1));
  const { pipelines } = ready(device, net)!;
  const group = bindGroup(device, DUST_PATCHES_LAYOUT, {
    params: { buffer: resources.params, size: QUILT.structs.DustPatchesParams.uniform.size },
    cells: resources.cells.current!,
    galaxies: resources.galaxies.current!,
    centres: resources.centres.current!,
    ...buffers,
  });
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  for (const [i, wave] of blocks.waves.entries()) {
    writeUniformBuffer(
      device,
      resources.params,
      QUILT.structs.DustPatchesParams.uniform,
      { canvas: [width, width], first: wave.first, count: wave.count, nCentres: 1 },
      i * DUST_PATCHES_SLOT_STRIDE,
    );
    pass.setBindGroup(0, group, [i * DUST_PATCHES_SLOT_STRIDE]);
    pass.setPipeline(pipelines.sample);
    pass.dispatchWorkgroups(Math.ceil((wave.count * DUST_PATCHES_BLOCK ** 2) / 64));
    pass.setPipeline(pipelines.cut);
    pass.dispatchWorkgroups(wave.count);
  }
  pass.end();
  device.queue.submit([encoder.finish()]);
}

/** A map over its mean inside 0.7 R, as the reference's dust is. */
function overMean(map: Float32Array, input: Float32Array, radiusKpc: number): Float32Array {
  const inner = map.filter((_, i) => {
    const onDisc = input[8 * i + 5] !== 0 || input[8 * i + 6] !== 0;
    return onDisc && Math.exp(input[8 * i + 4]! * 3) / radiusKpc < 0.7;
  });
  const mean = inner.reduce((sum, v) => sum + v, 0) / inner.length;
  return map.map((v) => v / mean);
}

/** Largest difference, and the mean one over the mean of `want`. */
function differences(got: Float32Array, want: Float32Array) {
  let max = 0;
  let sum = 0;
  let total = 0;
  got.forEach((v, i) => {
    const gap = Math.abs(v - want[i]!);
    max = Math.max(max, gap);
    sum += gap;
    total += Math.abs(want[i]!);
  });
  return { max: +max.toFixed(5), relativeMean: +(sum / total).toFixed(5) };
}

async function run() {
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter!.requestDevice();
  device.addEventListener('uncapturederror', (e) =>
    console.log((e as GPUUncapturedErrorEvent).error.message),
  );
  const net = createDustPatchesRenderer(device);

  const { input, side, radiusKpc } = referenceInput;
  await Promise.all(
    Object.values(net.pipelines).map((spec) => compilePipeline(device, spec).promise),
  );
  const usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST;
  const picture = device.createBuffer({ size: input.byteLength, usage });
  device.queue.writeBuffer(picture, 0, input);
  writeUniformBuffer(device, net.resources.maps, SHADER.structs.MapsParams.uniform, {
    side,
    radiusKpc,
  });
  // The flow stays in the renderer's targets; only its winding is read, to mirror the float library.
  const wind = await readbackThroughStaging(
    device,
    net.resources.readback,
    (encoder) => {
      encodeFlow(encoder, ready(device, net)!, picture, side);
      encoder.copyBufferToBuffer(net.resources.targets.current!, 0, net.resources.readback, 0, 32);
    },
    (mapped) => new Float32Array(mapped, 0, 8)[6]!,
  );
  const reference = await referenceCase(wind!);
  const replay: Record<string, unknown> = {};
  for (const [name, source] of Object.entries(reference.sources)) {
    setBufferData(device, net.resources.galaxies, source.library.galaxies);
    setBufferData(device, net.resources.centres, source.library.centres);
    setBufferData(device, net.resources.cells, source.library.cells);
    paste(net, source.blocks, side);
    const cells = side * side;
    const got = await readbackThroughStaging(
      device,
      net.resources.readback,
      (encoder) => {
        const maps = ready(device, net)!;
        encodeDetail(encoder, maps, side, true);
        encodeAmounts(encoder, maps, picture, side, 1);
        encodeLight(encoder, maps, picture, side, 1);
        [net.resources.detail, net.resources.channels].forEach((slot, i) =>
          encoder.copyBufferToBuffer(
            slot.current!,
            0,
            net.resources.readback,
            i * cells * 16,
            cells * 16,
          ),
        );
      },
      (mapped) => new Float32Array(mapped.slice(0, cells * 32)),
    );
    const column = (buffer: number, at: number) =>
      Float32Array.from({ length: cells }, (_, i) => got![buffer * cells * 4 + 4 * i + at]!);
    replay[name] = {
      pattern: differences(column(0, 0), reference.pattern),
      dust: differences(overMean(column(1, 0), input, radiusKpc), reference.dust),
      detailYoung: differences(column(0, 1), reference.detail.young),
      young: differences(column(1, 1), reference.light.young),
      old: differences(column(1, 2), reference.light.old),
      colour: differences(column(1, 3), reference.light.colour),
    };
  }

  Object.assign(window, {
    result: {
      adapter: adapter!.info.description || adapter!.info.vendor,
      replay,
    },
  });
}

run().catch((error) => Object.assign(window, { result: { error: String(error.stack ?? error) } }));
