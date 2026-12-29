import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { setBufferData } from '../../../../../../services/gpu/resources/setBufferData';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import {
  DUST_PATCHES_ENVELOPE_SIGMA,
  DUST_PATCHES_LANE_SIGMA,
} from '../../data/dustPatches.constants';
import { dispatchWith } from '../../utils/dispatchWith';
import { gaussianKernels } from '../../utils/gaussianKernels';
import { dispatchBlur } from '../dispatch/dispatchBlur';
import { dispatchHold } from '../dispatch/dispatchHold';
import { dispatchRingSums } from '../dispatch/dispatchRingSums';
import { AMOUNTS_LAYOUTS as LAYOUTS } from '../layouts/amountsLayouts';

/**
 * The dust of `resources.channels`, from the painted `picture` and `resources.detail` (after
 * `encodeDetail`). `coarse` is how many finished cells one here spans.
 */
export const encodeAmounts: EncodeFn<DustPatchesDef, [GPUBuffer, number, number]> = (
  encoder,
  renderer,
  picture,
  side,
  coarse,
) => {
  const { device, resources, pipelines } = renderer;
  setBufferData(
    device,
    resources.amountsKernel,
    gaussianKernels([DUST_PATCHES_ENVELOPE_SIGMA / coarse, DUST_PATCHES_LANE_SIGMA / coarse]),
  );
  const params = resources.maps;
  const { totals, tables, histogram } = resources;
  const [terms, bins, work, held, channels, detail] = [
    resources.terms,
    resources.bins,
    resources.work,
    resources.held,
    resources.channels,
    resources.detail,
  ].map((slot) => slot.current!) as [
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
  ];
  encoder.clearBuffer(histogram);
  const pass = encoder.beginComputePass({ label: 'galaxy:drawnAmounts' });
  const cells = Math.ceil(side / 8);
  const overCells = (pipeline: GPUComputePipeline, group: GPUBindGroup) =>
    dispatchWith(pass, pipeline, group, cells, cells);

  overCells(
    pipelines.amountsSource,
    bindGroup(device, LAYOUTS.amountsSource, { params, picture, source: terms }),
  );
  dispatchBlur(pass, renderer, terms, resources.amountsKernel.current!, side);
  const smoothed = resources.blurred.current!;

  overCells(
    pipelines.armRange,
    bindGroup(device, LAYOUTS.armRange, { params, picture, smoothed, histogram }),
  );
  overCells(
    pipelines.armHistogram,
    bindGroup(device, LAYOUTS.armHistogram, { params, picture, smoothed, histogram }),
  );
  dispatchWith(
    pass,
    pipelines.armStats,
    bindGroup(device, LAYOUTS.armStats, { histogram, tables }),
    1,
  );
  overCells(
    pipelines.armTerms,
    bindGroup(device, LAYOUTS.armTerms, { params, picture, smoothed, tables, terms, bins }),
  );
  dispatchRingSums(pass, renderer, side);
  dispatchWith(pass, pipelines.armNorm, bindGroup(device, LAYOUTS.armNorm, { totals, tables }), 1);
  overCells(
    pipelines.envelope,
    bindGroup(device, LAYOUTS.envelope, { params, picture, detail, smoothed, tables, work }),
  );

  overCells(
    pipelines.streakLane,
    bindGroup(device, LAYOUTS.streakLane, { params, picture, terms, bins, work, held }),
  );
  dispatchRingSums(pass, renderer, side);
  dispatchWith(
    pass,
    pipelines.usualSolve,
    bindGroup(device, LAYOUTS.usualSolve, { totals, tables }),
    1,
  );
  overCells(
    pipelines.shapeDust,
    bindGroup(device, LAYOUTS.shapeDust, { params, tables, work, held }),
  );
  dispatchHold(pass, renderer, held, side);

  overCells(
    pipelines.discTerms,
    bindGroup(device, LAYOUTS.discTerms, { params, terms, bins, held }),
  );
  dispatchRingSums(pass, renderer, side);
  overCells(
    pipelines.squeeze,
    bindGroup(device, LAYOUTS.squeeze, { params, totals, held, channels }),
  );
  pass.end();
};
