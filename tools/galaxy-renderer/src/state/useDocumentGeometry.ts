import { useMemo } from 'react';
import type { GalaxyDescription } from '../../../../src/@types/galaxy/GalaxyDescription';
import { fieldParamsOf } from '../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import { describeGalaxy } from '../../../../src/services/engine/galaxyGenerator/shared/describeGalaxy';
import { useAppSelector } from './hooks';

/** The frame Map draws the open galaxy in; null with none open. */
export function useDocumentGeometry(): GalaxyDescription | null {
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const look = useAppSelector((state) => state.document.look);
  return useMemo(
    () => (galaxy ? describeGalaxy(fieldParamsOf(galaxy, look.recipe, look.sprites.legacy)) : null),
    [galaxy, look],
  );
}
