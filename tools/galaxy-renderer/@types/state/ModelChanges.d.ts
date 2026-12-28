import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { DebugState } from './DebugState';
import type { ExtrasState } from './ExtrasState';
import type { ViewState } from './ViewState';

/** How many controls of a model's panel are off what was opened, and what a reset writes. */
export type ModelChanges = {
  readonly count: number;
  readonly galaxy?: Galaxy;
  readonly look?: GalaxyLook;
  readonly view?: Partial<ViewState>;
  readonly debug?: Partial<DebugState>;
  readonly extras?: Partial<ExtrasState>;
};
