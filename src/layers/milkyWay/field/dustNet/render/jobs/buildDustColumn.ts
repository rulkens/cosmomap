import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { compilePipeline } from '../../../../../../../packages/shared/src/services/gpu/pipelines/compilePipeline';
import { fetchWithProgress } from '../../../../../../../packages/shared/src/services/loading/fetchWithProgress';
import type { JobFn } from '../../../../../../@types/rendering/JobFn';
import { ready } from '../../../../../../services/gpu/ready';
import { releaseKeyed } from '../../../../../../services/gpu/resources/releaseKeyed';
import { resourcesFor } from '../../../../../../services/gpu/resources/resourcesFor';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustNet/dustNet.wesl?static';
import { writeUniformBuffer } from '../../../../../../utils/gpu/writeUniformBuffer';
import { ISM_MAP_AZ } from '../../../ismMap/data/ismMapAz';
import {
  DUST_NET_LAYER_BASES,
  DUST_NET_SLOT_STRIDE,
  DUST_NET_WEIGHTS_URL,
} from '../../data/dustNet.constants';
import type { DustNetColumn } from '../../@types/DustNetColumn';
import type { DustNetDef } from '../../@types/DustNetDef';
import type { DustNetInputs } from '../../@types/DustNetInputs';
import { parseDustNetWeights } from '../../utils/parseDustNetWeights';
import { planDustNetPasses } from '../../utils/planDustNetPasses';
import { DUST_NET_LAYOUT } from '../layouts/dustNetLayout';

/**
 * Runs the refiner on `inputs` into result `slot`, one submit a frame so no frame is held up.
 * Aborts between submits; a newer build then starts over in the same buffers.
 */
export const buildDustColumn: JobFn<
  DustNetDef,
  [DustNetInputs, DustNetColumn['slot'], AbortSignal],
  Omit<DustNetColumn, 'request'>
> = async (net, inputs, slot, signal) => {
  const { device, resources } = net;
  const { az, rings, span, ringStart, ringStep } = inputs;
  const built = { slot, az, rings, span, ringStart, ringStep };
  const compiled = Promise.all(
    Object.values(net.pipelines).map((spec) => compilePipeline(device, spec).promise),
  );
  if (inputs.column) {
    // no network, but the write pass still needs compiling
    await compiled;
    signal.throwIfAborted();
    const result = resourcesFor(device, resources.results, slot);
    device.queue.writeBuffer(result.column, 0, inputs.column);
    device.queue.writeBuffer(result.guide, 0, inputs.guide);
    return built;
  }
  const [bytes] = await Promise.all([
    fetchWithProgress(DUST_NET_WEIGHTS_URL, signal, () => {}),
    compiled,
  ]);
  signal.throwIfAborted();
  const { pipelines } = ready(device, net)!;
  device.queue.writeBuffer(resources.weights, 0, parseDustNetWeights(bytes));

  const levels = Math.log2(ISM_MAP_AZ / inputs.az);
  const submits = planDustNetPasses(inputs.az, inputs.rings, levels);
  const work = (name: string) => resourcesFor(device, resources.work, name).buffer;
  const result = resourcesFor(device, resources.results, slot);
  // Level 0 reads the guide; each later one the column its predecessor wrote.
  const columns = [work('guide'), work('odd'), work('even'), result.column];
  const columnAt = (level: number) => (level === levels ? result.column : columns[level]!);
  const [a, b] = [work('hiddenA'), work('hiddenB')];
  device.queue.writeBuffer(columnAt(0), 0, inputs.guide);
  device.queue.writeBuffer(result.guide, 0, inputs.guide);
  submits.flat().forEach((pass, i) => {
    writeUniformBuffer(
      device,
      resources.params,
      SHADER.structs.DustNetParams.uniform,
      {
        size: [inputs.az << pass.level, inputs.rings << pass.level],
        firstRow: pass.firstRow,
        weightBase: DUST_NET_LAYER_BASES[pass.layer]!,
        seed: inputs.seed,
        span: inputs.span,
        radiusKpc: inputs.radiusKpc,
      },
      i * DUST_NET_SLOT_STRIDE,
    );
  });

  // Each pass reads one hidden buffer and writes the other; the order leaves the logits in `a`.
  const flips = {
    logColumn: [b, a],
    contrast: [a, b],
    inputs: [b, a],
    convIn: [a, b],
    convOut: [b, a],
    refine: [a, b],
  } as const;
  const params = { buffer: resources.params, size: SHADER.structs.DustNetParams.uniform.size };
  let offset = 0;
  for (const submit of submits) {
    const encoder = device.createCommandEncoder({ label: 'galaxy:dustNet' });
    const pass = encoder.beginComputePass({ label: 'galaxy:dustNet' });
    for (const { entry, level, layer, rows } of submit) {
      const [src, dst] = entry === 'convHidden' ? (layer % 2 ? [b, a] : [a, b]) : flips[entry];
      const coarse = columnAt(level);
      const fine = columnAt(level + 1);
      pass.setPipeline(pipelines[entry]);
      pass.setBindGroup(
        0,
        bindGroup(device, DUST_NET_LAYOUT, {
          params,
          weights: resources.weights,
          coarse,
          src,
          dst,
          fine,
        }),
        [offset],
      );
      pass.dispatchWorkgroups(Math.ceil((inputs.az << level) / 8), Math.ceil(rows / 8));
      offset += DUST_NET_SLOT_STRIDE;
    }
    pass.end();
    device.queue.submit([encoder.finish()]);
    await device.queue.onSubmittedWorkDone();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    signal.throwIfAborted();
  }
  releaseKeyed(resources.work);
  return built;
};
