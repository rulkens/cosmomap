import type { SplatTarget } from '../../../splats/@types/SplatTarget';
import type { SplatTargetId } from '../../../splats/@types/SplatTargetId';
import type { SplatRenderTargets } from '../../../splats/@types/SplatRenderTargets';
import type { RenderTargets } from '../../../../../@types/rendering/RenderTargets';
import { DUST_TRANSMIT_LAYER_COUNT } from '../../../splats/data/dustTransmitRow';
import { DUST_TRANSMIT_ROW_ID } from '../data/dustTransmitRowId.constants';
import { fieldTargetRowId } from './fieldTargetRowId';

/**
 * The field's targets by their `mw-field-*` row ids. `extras` is there when the caller allocates
 * it, the JWST `dustView` when its view is on; the app has neither.
 */
export function fieldRenderTargetsOf(
  targets: Pick<RenderTargets, 'viewOf' | 'sizeOf' | 'layerViewOf'>,
  targetIds: readonly SplatTargetId[],
  dustViewWanted: boolean,
): SplatRenderTargets {
  const target = (id: SplatTargetId | 'dustView'): SplatTarget => ({
    view: targets.viewOf(fieldTargetRowId(id)),
    sizePx: targets.sizeOf(fieldTargetRowId(id)),
  });
  return {
    dustMap: target('dustMap'),
    dustTransmit: {
      view: targets.viewOf(DUST_TRANSMIT_ROW_ID),
      layers: Array.from({ length: DUST_TRANSMIT_LAYER_COUNT }, (_unused, layer) =>
        targets.layerViewOf(DUST_TRANSMIT_ROW_ID, layer),
      ),
    },
    field: target('field'),
    shells: target('shells'),
    young: target('young'),
    dig: target('dig'),
    extras: targetIds.includes('extras') ? target('extras') : undefined,
    dustView: dustViewWanted ? target('dustView') : undefined,
  };
}
