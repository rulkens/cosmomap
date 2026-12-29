import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { DispatchFn } from '../../../../../../@types/rendering/DispatchFn';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { BLUR_LAYOUT } from '../layouts/blurLayout';

/** `from`'s `side`² vec4s into `resources.blurred`, each channel by its own of `kernel`'s. */
export const dispatchBlur: DispatchFn<DustPatchesDef, [GPUBuffer, GPUBuffer, number]> = (
  pass,
  { device, resources, pipelines },
  from,
  kernel,
  side,
) => {
  const bytes = side * side * 16;
  const across = ensureBufferBytes(device, resources.blurTmp, bytes);
  const out = ensureBufferBytes(device, resources.blurred, bytes);
  const cells = Math.ceil(side / 8);
  const run = (pipeline: GPUComputePipeline, source: GPUBuffer, blurred: GPUBuffer) => {
    pass.setPipeline(pipeline);
    pass.setBindGroup(
      0,
      bindGroup(device, BLUR_LAYOUT, { params: resources.maps, kernel, source, blurred }),
    );
    pass.dispatchWorkgroups(cells, cells);
  };
  run(pipelines.blurAcross, from, across);
  run(pipelines.blurDown, across, out);
};
