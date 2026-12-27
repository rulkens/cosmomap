import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { setBufferData } from '../../../../../../services/gpu/resources/setBufferData';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { DUST_PATCHES_LIGHT_SIGMA } from '../../data/dustPatches.constants';
import { dispatchWith } from '../../utils/dispatchWith';
import { gaussianKernels } from '../../utils/gaussianKernels';
import { dispatchBlur } from '../dispatch/dispatchBlur';
import { dispatchHold } from '../dispatch/dispatchHold';
import { dispatchRingSums } from '../dispatch/dispatchRingSums';
import { LIGHT_LAYOUTS as LAYOUTS } from '../layouts/lightLayouts';

/** The young, old and colour of `resources.channels`, after `encodeAmounts`, which left the dust. */
export const encodeLight: EncodeFn<DustPatchesDef, [GPUBuffer, number, number]> = (
  encoder,
  renderer,
  picture,
  side,
  coarse,
) => {
  const { device, resources, pipelines } = renderer;
  const sigma = DUST_PATCHES_LIGHT_SIGMA / coarse;
  setBufferData(device, resources.lightKernel, gaussianKernels([sigma, sigma, sigma, sigma]));
  const params = resources.maps;
  const { totals, tables } = resources;
  const [terms, bins, held, heldOld, channels, detail] = [
    resources.terms,
    resources.bins,
    resources.held,
    resources.work,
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
  const pass = encoder.beginComputePass({ label: 'galaxy:drawnLight' });
  const cells = Math.ceil(side / 8);
  const overCells = (pipeline: GPUComputePipeline, group: GPUBindGroup) =>
    dispatchWith(pass, pipeline, group, cells, cells);

  overCells(
    pipelines.lightSource,
    bindGroup(device, LAYOUTS.lightSource, { params, picture, source: terms }),
  );
  dispatchBlur(pass, renderer, terms, resources.lightKernel.current!, side);
  const smoothed = resources.blurred.current!;
  overCells(
    pipelines.meanTerms,
    bindGroup(device, LAYOUTS.meanTerms, { params, picture, terms, bins }),
  );
  dispatchRingSums(pass, renderer, side);
  dispatchWith(
    pass,
    pipelines.meanSolve,
    bindGroup(device, LAYOUTS.meanSolve, { totals, tables }),
    1,
  );
  overCells(
    pipelines.lightShape,
    bindGroup(device, LAYOUTS.lightShape, {
      params,
      picture,
      detail,
      smoothed,
      tables,
      held,
      heldOld,
    }),
  );
  dispatchHold(pass, renderer, held, side);
  dispatchHold(pass, renderer, heldOld, side);
  overCells(
    pipelines.lightTake,
    bindGroup(device, LAYOUTS.lightTake, {
      params,
      detail,
      smoothed,
      held,
      heldOld,
      channels,
    }),
  );
  for (let thrice = 0; thrice < 3; thrice++) {
    overCells(
      pipelines.colourTerms,
      bindGroup(device, LAYOUTS.colourTerms, { params, picture, terms, bins, channels }),
    );
    dispatchRingSums(pass, renderer, side);
    dispatchWith(
      pass,
      pipelines.colourSolve,
      bindGroup(device, LAYOUTS.colourSolve, { totals, tables }),
      1,
    );
    overCells(
      pipelines.colourApply,
      bindGroup(device, LAYOUTS.colourApply, { params, picture, tables, channels }),
    );
  }
  pass.end();
};
