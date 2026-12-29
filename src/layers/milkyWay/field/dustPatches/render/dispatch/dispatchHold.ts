import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { DispatchFn } from '../../../../../../@types/rendering/DispatchFn';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { dispatchWith } from '../../utils/dispatchWith';
import { HOLD_LAYOUT } from '../layouts/holdLayout';
import { dispatchRingSums } from './dispatchRingSums';

/**
 * hold.wesl over `held`, twice: arm and other cells overlap by their weights, so one pass leaves part
 * of the difference.
 */
export const dispatchHold: DispatchFn<DustPatchesDef, [GPUBuffer, number]> = (
  pass,
  renderer,
  held,
  side,
) => {
  const { device, resources, pipelines } = renderer;
  const group = bindGroup(device, HOLD_LAYOUT, {
    params: resources.maps,
    held,
    terms: resources.terms.current!,
    bins: resources.bins.current!,
    totals: resources.totals,
    tables: resources.tables,
  });
  const cells = Math.ceil(side / 8);
  for (let twice = 0; twice < 2; twice++) {
    dispatchWith(pass, pipelines.holdTerms, group, cells, cells);
    dispatchRingSums(pass, renderer, side);
    dispatchWith(pass, pipelines.holdSolve, group, 1);
    dispatchWith(pass, pipelines.holdApply, group, cells, cells);
  }
};
