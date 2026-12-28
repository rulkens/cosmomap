import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { dispatchWith } from '../../utils/dispatchWith';
import { dispatchRingSums } from '../dispatch/dispatchRingSums';
import { DETAIL_LAYOUTS } from '../layouts/detailLayouts';

/**
 * `resources.detail` for `side`² cells: read off the quilt's canvas, or flat for the draft, which
 * has none. The first encode of the maps after the painting: it sizes their per-cell buffers.
 */
export const encodeDetail: EncodeFn<DustPatchesDef, [number, boolean]> = (
  encoder,
  renderer,
  side,
  quilted,
) => {
  const { device, resources, pipelines } = renderer;
  for (const slot of [resources.work, resources.held, resources.channels, resources.terms]) {
    ensureBufferBytes(device, slot, side * side * 16);
  }
  const bins = ensureBufferBytes(device, resources.bins, side * side * 4);
  const detail = ensureBufferBytes(device, resources.detail, side * side * 16);
  const terms = resources.terms.current!;
  const params = resources.maps;
  const totals = resources.totals;
  const cells = Math.ceil(side / 8);
  const pass = encoder.beginComputePass({ label: 'galaxy:drawnDetail' });
  if (quilted) {
    const canvas = resources.canvas.current!;
    dispatchWith(
      pass,
      pipelines.quiltTerms,
      bindGroup(device, DETAIL_LAYOUTS.quiltTerms, { params, canvas, terms, bins }),
      cells,
      cells,
    );
    dispatchRingSums(pass, renderer, side);
    dispatchWith(
      pass,
      pipelines.quiltDetail,
      bindGroup(device, DETAIL_LAYOUTS.quiltDetail, { params, canvas, totals, detail }),
      cells,
      cells,
    );
  } else {
    dispatchWith(
      pass,
      pipelines.flatDetail,
      bindGroup(device, DETAIL_LAYOUTS.flatDetail, { params, detail }),
      cells,
      cells,
    );
  }
  pass.end();
};
