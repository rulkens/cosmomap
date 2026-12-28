import { useMemo } from 'react';
import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import { fieldParamsOf } from '../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import { useAppSelector } from './hooks';

/** The open document as the old generators' knobs, which their sliders show; null before one opens. */
export function useGalaxyParams(): GalaxyParams | null {
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const { recipe, sprites } = useAppSelector((state) => state.document.look);
  return useMemo(
    () => (galaxy ? fieldParamsOf(galaxy, recipe, sprites.legacy) : null),
    [galaxy, recipe, sprites.legacy],
  );
}
