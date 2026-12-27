import type { GalaxyValueName } from '../../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import { changedValues } from './document/changedValues';
import { nextEditStep } from './document/nextEditStep';
import { withLoadedValues } from './document/withLoadedValues';
import { useAppDispatch, useAppSelector } from './hooks';
import { galaxyEdited } from './slices/documentSlice';

/** The way back for some of the galaxy's own values, one undo entry; undefined while unchanged. */
export function useGalaxyValueRestore(names: readonly GalaxyValueName[]): (() => void) | undefined {
  const dispatch = useAppDispatch();
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const loaded = useAppSelector((state) => state.ui.loaded?.galaxy);
  if (!galaxy || !loaded) return undefined;
  const changed = changedValues(loaded, galaxy).filter((name) => names.includes(name));
  if (changed.length === 0) return undefined;

  return () =>
    dispatch(
      galaxyEdited({
        galaxy: withLoadedValues(galaxy, loaded, changed),
        step: nextEditStep('reset'),
      }),
    );
}
