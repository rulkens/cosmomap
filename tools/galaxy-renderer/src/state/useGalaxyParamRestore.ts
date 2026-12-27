import { useMemo } from 'react';
import { fieldParamsOf } from '../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import type { GalaxySliderKey } from '../../@types/data/GalaxySliderKey';
import { countChanges } from '../data/countChanges';
import { patchGalaxyParam } from '../data/patchGalaxyParam';
import { readGalaxyParam } from '../data/readGalaxyParam';
import { nextEditStep } from './document/nextEditStep';
import { useAppDispatch, useAppSelector } from './hooks';
import { galaxyParamsApplied } from './slices/documentSlice';
import { useGalaxyParams } from './useGalaxyParams';

/** The way back for old generator knobs: the function for some keys, undefined while unchanged. */
export function useGalaxyParamRestore(): (
  keys: readonly GalaxySliderKey[],
) => (() => void) | undefined {
  const dispatch = useAppDispatch();
  const now = useGalaxyParams();
  const loaded = useAppSelector((state) => state.ui.loaded);
  const base = useMemo(
    () => loaded && fieldParamsOf(loaded.galaxy, loaded.look.recipe, loaded.look.sprites.legacy),
    [loaded],
  );

  return (keys) => {
    if (!now || !base) return undefined;
    const changed = keys.filter(
      (key) => countChanges(readGalaxyParam(now, key), readGalaxyParam(base, key)) > 0,
    );
    if (changed.length === 0) return undefined;
    return () => {
      const next = changed.reduce(
        (held, key) => ({ ...held, ...patchGalaxyParam(held, key, readGalaxyParam(base, key)) }),
        now,
      );
      dispatch(galaxyParamsApplied({ patch: next, step: nextEditStep('reset') }));
    };
  };
}
