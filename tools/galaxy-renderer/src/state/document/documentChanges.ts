import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import type { GalaxyLook } from '../../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { DebugState } from '../../../@types/state/DebugState';
import type { ExtrasState } from '../../../@types/state/ExtrasState';
import type { ModelChanges } from '../../../@types/state/ModelChanges';
import type { ViewState } from '../../../@types/state/ViewState';
import { countChanges } from '../../data/countChanges';
import { DEFAULT_DEBUG_STATE } from '../../data/defaultDebugState';
import { DEFAULT_EXTRAS_STATE } from '../../data/defaultExtrasState';
import { SHAPE_ROWS } from '../../data/shapeRows';
import { changedValues } from './changedValues';
import { valueNameOfMeasure } from './valueNameOfMeasure';
import { viewStateOf } from './viewStateOf';
import { withLoadedValues } from './withLoadedValues';

const SHAPE_VALUES: ReadonlySet<GalaxyValueName> = new Set(
  SHAPE_ROWS.map((row) => valueNameOfMeasure(row.name)),
);

// The fade's knobs sit under VIEW, so no model counts them.
const VIEW_DEBUG_KEYS = Object.keys(DEFAULT_DEBUG_STATE).filter(
  (key) => !key.startsWith('fade'),
) as (keyof DebugState)[];

/**
 * What the chosen model's panel shows that is off the opened document. The other models' settings
 * do not draw, and the common VIEW and FILES sections are not a model's.
 */
export function documentChanges(state: {
  readonly loaded: GalaxyDocument;
  readonly galaxy: Galaxy;
  readonly look: GalaxyLook;
  readonly view: ViewState;
  readonly debug: DebugState;
  readonly extras: Pick<ExtrasState, 'enabled' | 'count'>;
}): ModelChanges {
  const { loaded, galaxy, look, view, debug, extras } = state;
  const { model } = look;
  let count = 0;

  const names = changedValues(loaded.galaxy, galaxy).filter(
    (name) => model === 'map' || SHAPE_VALUES.has(name),
  );
  const seed = galaxy.seed === loaded.galaxy.seed ? 0 : 1;
  count += names.length + seed;
  const held = count > 0 ? withLoadedValues(galaxy, loaded.galaxy, names) : galaxy;
  const resetGalaxy = count > 0 ? { ...held, seed: loaded.galaxy.seed } : undefined;

  // The look's parts that the model's panel edits.
  const parts =
    model === 'map'
      ? (['map'] as const)
      : model === 'field'
        ? (['recipe', 'field'] as const)
        : (['recipe', 'sprites'] as const);
  let resetLook: GalaxyLook | undefined;
  for (const part of parts) {
    const n = countChanges(look[part], loaded.look[part]);
    if (n === 0) continue;
    count += n;
    resetLook = { ...(resetLook ?? look), [part]: loaded.look[part] };
  }

  const changed = <T extends object>(now: T, base: T, keys: readonly (keyof T)[]) => {
    const moved = keys.filter((key) => countChanges(now[key], base[key]) > 0);
    count += moved.length;
    return moved.length === 0
      ? undefined
      : (Object.fromEntries(moved.map((key) => [key, base[key]])) as Partial<T>);
  };

  return {
    galaxy: resetGalaxy,
    look: resetLook,
    view: model === 'sprites' ? undefined : changed(view, viewStateOf(loaded), ['colourStrength']),
    debug: model === 'field' ? changed(debug, DEFAULT_DEBUG_STATE, VIEW_DEBUG_KEYS) : undefined,
    extras:
      model === 'sprites' ? changed(extras, DEFAULT_EXTRAS_STATE, ['enabled', 'count']) : undefined,
    count,
  };
}
