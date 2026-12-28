import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { DispatchFn } from '../../../../../../@types/rendering/DispatchFn';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { DUST_PATCHES_RING_SUM_BINS } from '../../data/dustPatches.constants';
import { dispatchWith } from '../../utils/dispatchWith';
import { RING_SUMS_LAYOUT } from '../layouts/ringSumsLayout';

/**
 * `resources.terms` summed by `resources.bins` over `side`² cells, into `resources.totals`; or their
 * largest.
 */
export const dispatchRingSums: DispatchFn<DustPatchesDef, [number, 'max'?]> = (
  pass,
  { device, resources, pipelines },
  side,
  max,
) => {
  const group = bindGroup(device, RING_SUMS_LAYOUT, {
    params: resources.maps,
    bins: resources.bins.current!,
    terms: resources.terms.current!,
    rowSums: ensureBufferBytes(device, resources.rowSums, side * DUST_PATCHES_RING_SUM_BINS * 16),
    totals: resources.totals,
  });
  const [rows, over] = max
    ? [pipelines.maxRows, pipelines.maxBins]
    : [pipelines.sumRows, pipelines.sumBins];
  dispatchWith(pass, rows, group, Math.ceil(side / 16));
  dispatchWith(pass, over, group, Math.ceil(DUST_PATCHES_RING_SUM_BINS / 32));
};
