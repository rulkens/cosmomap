import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyLook } from '../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import { GALAXY_MEASURES } from '../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import type { DebugState } from '../../@types/state/DebugState';
import type { ExtrasState } from '../../@types/state/ExtrasState';
import type { ViewState } from '../../@types/state/ViewState';
import { armsToWire } from './armsToWire';

/**
 * A view as a link's `set` is a partial of it: `g` the galaxy's editable values by measure name,
 * `a` and `m` its curves (`armsToWire`), `k` the look, `v` the picture, `d` the debug layers, `x`
 * the extra galaxies.
 */
export function documentWireOf(state: {
  readonly galaxy: Galaxy;
  readonly look: GalaxyLook;
  readonly view: ViewState;
  readonly debug: DebugState;
  readonly extras: Pick<ExtrasState, 'enabled' | 'count'>;
}) {
  const { galaxy, look, view, debug, extras } = state;
  const values = Object.entries(GALAXY_MEASURES).flatMap(([name, { read, write }]) => {
    // The arm rows are means read off the curves, which travel whole.
    const value = write && !name.startsWith('arms.') ? read(galaxy) : null;
    return value === null ? [] : [[name, value] as const];
  });
  return {
    g: { seed: galaxy.seed, ...Object.fromEntries(values) },
    ...armsToWire(galaxy),
    k: look,
    v: view,
    d: debug,
    x: { enabled: extras.enabled, count: extras.count },
  };
}
