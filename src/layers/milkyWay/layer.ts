/**
 * The milkyWay Layer: one disk drawn by the active galaxy model (`models/README.md`; the
 * `renderer` setting picks it), with one planner, one encode compute and one composite and pick
 * pass, plus its show and label entries, the "You are here" label, the selection row, the source
 * entry, the DebugPanel tuning section, the InfoCard detail cards and the tier re-seed.
 */

import type { MilkyWayAssetKey } from './@types/MilkyWayAssetKey';
import { defineLayer } from '../../services/engine/layer/defineLayer';
import { milkyWayLayerSettings } from './state/slices';
import { milkyWayVisibility } from './visibility';
import { MILKY_WAY_SOURCE_ROWS } from './sources/milkyWaySourceRows';
import { create } from './create';
import { destroy } from './destroy';
import { milkyWayPlanner } from './frame';
import { MILKY_WAY_AGGREGATE_TARGET } from './models/sprites/render/milkyWayAggregateTarget';
import { FIELD_TARGET_ROWS } from './models/field/render/fieldTargetRows';
import { milkyWayEncodeCompute } from './models/computes/milkyWayEncodeCompute';
import { milkyWayPass } from './models/passes/milkyWayPass';
import { rowsWhileModel } from './models/utils/rowsWhileModel';
import { modelAssetRequestOf } from './models/utils/modelAssetRequestOf';
import { milkyWayLabelSource } from './card/present/milkyWayLabelSource';
import { milkyWaySelectionRow } from './selection/milkyWaySelectionRow';
import { milkyWaySelectionKinds } from './selection/kinds';
import { milkyWaySearch } from './card/present/milkyWaySearch';
import { reseedMilkyWayStarCountSaga } from './tuning/sagas/reseedMilkyWayStarCountSaga';
import MilkyWayTuningSectionContainer from './tuning/ui/MilkyWayTuningSectionContainer';
import MilkyWayDetailCard from './card/ui/MilkyWayDetailCard/MilkyWayDetailCard';
import CompactMilkyWayCard from './card/ui/CompactMilkyWayCard/CompactMilkyWayCard';

export const milkyWayLayer = defineLayer({
  name: 'milkyWay',
  settings: milkyWayLayerSettings,
  visibility: milkyWayVisibility,
  sources: MILKY_WAY_SOURCE_ROWS,
  targets: [
    ...rowsWhileModel('sprites', [MILKY_WAY_AGGREGATE_TARGET]),
    ...rowsWhileModel('field', FIELD_TARGET_ROWS),
  ],
  create,
  destroy,
  // The one row. The `approachSun` lead is wide because the field's build takes a second or more
  // while a zoom crosses a decade of distance per second; loading still starts outside the Solar
  // System, so booting at Earth builds nothing. `gates` holds the disk at fade 0 until the commit.
  assets: (runtime) => [
    {
      key: 'milkyWayFieldModel' satisfies MilkyWayAssetKey,
      slot: runtime.fieldModelSlot,
      req: ({ settings: { milkyWay } }) => modelAssetRequestOf(milkyWay),
      demand: { near: { band: 'approachSun', edge: 'in', lead: 1000, release: 2000 } },
      priority: 92, // late: after the galaxy catalog (90); 88 is the black-hole LUT, 89 the dust mask
      gates: 'milkyWayDisk',
    },
  ],
  planners: (runtime) => [milkyWayPlanner(runtime)],
  // A second `milkyWayPlanner(runtime)` (here and in `passes`) is only a typed handle: the result
  // store keys by planner name, so both read the one `planners` value.
  computes: (runtime) => [milkyWayEncodeCompute(runtime, milkyWayPlanner(runtime))],
  passes: (runtime) => [milkyWayPass(runtime, milkyWayPlanner(runtime))],
  guides: (runtime) => ({
    screenLabels: [milkyWayLabelSource(runtime.pickCode)],
  }),
  selection: {
    kinds: milkyWaySelectionKinds,
    rows: (runtime) => [milkyWaySelectionRow(runtime.pickCode)],
  },
  search: () => milkyWaySearch(),
  sagas: [reseedMilkyWayStarCountSaga],
  ui: [
    { slot: 'debug', content: MilkyWayTuningSectionContainer },
    {
      slot: 'detailCard',
      content: {
        type: 'milkyWay',
        Detail: MilkyWayDetailCard,
        Compact: CompactMilkyWayCard,
      },
    },
  ],
});
