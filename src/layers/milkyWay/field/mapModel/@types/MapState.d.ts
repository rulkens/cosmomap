import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { DustNetColumn } from '../../dustNet/@types/DustNetColumn';
import type { DustWindowState } from '../../dustWindow/@types/DustWindowState';
import type { FieldStageLedger } from '../../stages/@types/FieldStageLedger';
import type { MapDustInputs } from './MapDustInputs';
import type { MapModelAsset } from './MapModelAsset';
import type { MapModelInput } from './MapModelInput';
import type { MapStageName } from './MapStageName';

/** What Map holds beside the shared `FieldState`, whose volume bake and on edge it uses too. */
export type MapState = {
  readonly modelSlot: AssetSlot<MapModelAsset | null, Omit<MapModelInput, 'generated'> | 'v1'>;
  readonly column: AssetSlot<DustNetColumn, MapDustInputs>;
  /** The model each request was made from: what to draw once its column lands. */
  readonly assets: WeakMap<MapDustInputs, MapModelAsset>;
  /** The model Map draws: its column has landed. Null before the first and after Map is left. */
  committed: MapModelAsset | null;
  readonly ledger: FieldStageLedger<MapStageName>;
  /** The dust layer's camera window, filled a few tiles a frame. */
  readonly dustWindow: DustWindowState;
};
