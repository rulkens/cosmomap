import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { DUST_PATCHES_FLOW_BINS } from '../../data/dustPatches.constants';
import { dispatchBlur } from '../dispatch/dispatchBlur';
import { FLOW_LAYOUTS } from '../layouts/flowLayouts';

/**
 * From the painted `picture` to the quilt's `targets`. `resources.maps` must already hold this
 * picture's side and radius.
 */
export const encodeFlow: EncodeFn<DustPatchesDef, [GPUBuffer, number]> = (
  encoder,
  renderer,
  picture,
  side,
) => {
  const { device, resources, pipelines } = renderer;
  const offsets = resources.offsets;
  const targets = ensureBufferBytes(device, resources.targets, side * side * 32);
  const directions = ensureBufferBytes(device, resources.terms, side * side * 16);
  encoder.clearBuffer(offsets, 0, (DUST_PATCHES_FLOW_BINS + 1) * 4);
  const pass = encoder.beginComputePass({ label: 'galaxy:flow' });
  const cells = Math.ceil(side / 8);
  const run = (pipeline: GPUComputePipeline, group: GPUBindGroup, x: number, y = 1) => {
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    pass.dispatchWorkgroups(x, y);
  };
  const params = resources.maps;
  run(
    pipelines.flowOffsets,
    bindGroup(device, FLOW_LAYOUTS.flowOffsets, { params, picture, offsets }),
    cells,
    cells,
  );
  run(pipelines.flowMedian, bindGroup(device, FLOW_LAYOUTS.flowMedian, { offsets }), 1);
  run(
    pipelines.flowTarget,
    bindGroup(device, FLOW_LAYOUTS.flowTarget, { params, picture, offsets, targets, directions }),
    cells,
    cells,
  );
  dispatchBlur(pass, renderer, directions, resources.flowKernel, side);
  const smoothed = resources.blurred.current!;
  run(
    pipelines.flowBend,
    bindGroup(device, FLOW_LAYOUTS.flowBend, { params, targets, smoothed }),
    cells,
    cells,
  );
  pass.end();
};
