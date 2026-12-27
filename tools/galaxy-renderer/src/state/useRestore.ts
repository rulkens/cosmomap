import { countChanges } from '../data/countChanges';
import { DEFAULT_DEBUG_STATE } from '../data/defaultDebugState';
import { DEFAULT_EXTRAS_STATE } from '../data/defaultExtrasState';
import { valueAt } from '../utils/valueAt';
import { viewStateOf } from './document/viewStateOf';
import { useAppDispatch, useAppSelector } from './hooks';
import { valuesRestored } from './valuesRestored';

/**
 * The way back for the settings at `paths`: to the loaded galaxy's own, or to the default where a
 * galaxy carries none. Undefined while they are all there already. Galaxy values are not settings:
 * they go back through undo history (`useGalaxyValueRestore`).
 */
export function useRestore(paths: readonly string[]): (() => void) | undefined {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector((state) => state.ui.loaded);
  const model = useAppSelector((state) => state.document.look.model);
  const baseline = loaded && {
    document: { look: loaded.look },
    view: viewStateOf(loaded, model),
    debug: DEFAULT_DEBUG_STATE,
    extras: DEFAULT_EXTRAS_STATE,
  };
  const changed = useAppSelector(
    (state) =>
      !!baseline &&
      paths.some((path) => countChanges(valueAt(state, path), valueAt(baseline, path)) > 0),
  );
  if (!changed) return undefined;

  return () =>
    dispatch(
      valuesRestored(Object.fromEntries(paths.map((path) => [path, valueAt(baseline, path)]))),
    );
}
