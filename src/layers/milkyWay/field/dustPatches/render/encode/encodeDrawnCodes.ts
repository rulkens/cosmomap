import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import { setBufferData } from '../../../../../../services/gpu/resources/setBufferData';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/drawnMaps.wesl?static';
import { writeUniformBuffer } from '../../../../../../utils/gpu/writeUniformBuffer';
import type { DrawnArmsRequest } from '../../../drawnArms/@types/DrawnArmsRequest';
import { DRAWN_ARMS_STRETCH_SIGMA_KPC } from '../../../drawnArms/data/drawnArms.constants';
import { armStretches } from '../../../drawnArms/utils/armStretches';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { dispatchWith } from '../../utils/dispatchWith';
import { dispatchRingSums } from '../dispatch/dispatchRingSums';
import { DRAWN_LAYOUTS as LAYOUTS } from '../layouts/drawnLayouts';

/**
 * `resources.codes` from `resources.channels` (after `encodeLight`): the request's bar and measured
 * rings laid on them, the arms' complexes on the young light, and every map's codes.
 */
export const encodeDrawnCodes: EncodeFn<DustPatchesDef, [GPUBuffer, DrawnArmsRequest, number]> = (
  encoder,
  renderer,
  picture,
  request,
  side,
) => {
  const { device, resources, pipelines } = renderer;
  const { radiusKpc, bar, rings } = request;
  const sigma = ((DRAWN_ARMS_STRETCH_SIGMA_KPC / radiusKpc) * side) / 2; // cells
  const stretches = armStretches(request);
  // dust, young, old, colour; each at its own map's resolution
  const measured = rings ? [rings.dust, rings.young, rings.old, rings.colour] : [[], [], [], []];
  writeUniformBuffer(device, resources.drawn, SHADER.structs.DrawnParams.uniform, {
    bar: bar ? [bar.angle, bar.length, bar.ratio, 0] : [0, 0, 0, 0],
    stretches: stretches.length,
    stretchReach: Math.ceil(3 * sigma),
    stretchSigma: sigma,
    rMin: rings?.rMin ?? 0,
    rings: measured.map((channel) => channel.length) as [number, number, number, number],
  });
  const centres = new Float32Array(4 * Math.max(stretches.length, 1));
  stretches.forEach(({ centre: [x, z], gain }, i) =>
    centres.set([((x + 1) / 2) * side - 0.5, ((z + 1) / 2) * side - 0.5, gain - 1], 4 * i),
  );
  setBufferData(device, resources.stretches, centres);
  setBufferData(device, resources.measured, Float32Array.from(rings ? measured.flat() : [0]));

  const params = resources.maps;
  const { drawn, totals, tables } = resources;
  const [terms, bins, lit, channels, profile, centreBuffer] = [
    resources.terms,
    resources.bins,
    resources.held,
    resources.channels,
    resources.measured,
    resources.stretches,
  ].map((slot) => slot.current!) as [
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
    GPUBuffer,
  ];
  const out = ensureBufferBytes(device, resources.codes, side * side * 12);
  const pass = encoder.beginComputePass({ label: 'galaxy:drawnCodes' });
  const cells = Math.ceil(side / 8);
  const overCells = (pipeline: GPUComputePipeline, group: GPUBindGroup) =>
    dispatchWith(pass, pipeline, group, cells, cells);

  if (bar) {
    overCells(
      pipelines.barTerms,
      bindGroup(device, LAYOUTS.barTerms, { params, picture, terms, bins, channels }),
    );
    dispatchRingSums(pass, renderer, side);
    dispatchWith(
      pass,
      pipelines.barSolve,
      bindGroup(device, LAYOUTS.barSolve, { totals, tables }),
      1,
    );
    overCells(
      pipelines.barApply,
      bindGroup(device, LAYOUTS.barApply, { params, drawn, picture, tables, channels }),
    );
  }
  if (rings) {
    overCells(
      pipelines.ringTerms,
      bindGroup(device, LAYOUTS.ringTerms, { params, terms, bins, channels }),
    );
    dispatchRingSums(pass, renderer, side);
    dispatchWith(
      pass,
      pipelines.ringOwn,
      bindGroup(device, LAYOUTS.ringOwn, { totals, tables }),
      3,
    );
    overCells(
      pipelines.ringWanted,
      bindGroup(device, LAYOUTS.ringWanted, { params, drawn, measured: profile, terms, bins }),
    );
    dispatchRingSums(pass, renderer, side);
    dispatchWith(
      pass,
      pipelines.ringSolve,
      bindGroup(device, LAYOUTS.ringSolve, { totals, tables }),
      1,
    );
    overCells(
      pipelines.ringApply,
      bindGroup(device, LAYOUTS.ringApply, { params, drawn, measured: profile, tables, channels }),
    );
  }

  overCells(
    pipelines.litTerms,
    bindGroup(device, LAYOUTS.litTerms, {
      params,
      drawn,
      stretches: centreBuffer,
      terms,
      bins,
      lit,
      channels,
    }),
  );
  dispatchRingSums(pass, renderer, side, 'max');
  dispatchWith(pass, pipelines.takeMax, bindGroup(device, LAYOUTS.takeMax, { totals, tables }), 1);
  overCells(
    pipelines.offTerms,
    bindGroup(device, LAYOUTS.offTerms, { params, terms, bins, channels }),
  );
  dispatchRingSums(pass, renderer, side);
  overCells(
    pipelines.codes,
    bindGroup(device, LAYOUTS.codes, { params, totals, tables, lit, channels, out }),
  );
  pass.end();
};
