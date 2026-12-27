import { useMemo } from 'react';
import type { GalaxyDescription } from '../../../../src/@types/galaxy/GalaxyDescription';
import { fieldHostTuningOfDocument } from '../../../../src/layers/milkyWay/document/utils/fieldHostTuningOfDocument';
import { useAppSelector } from './hooks';

/** The frame Map draws the open galaxy in; null with none open. */
export function useDocumentGeometry(): GalaxyDescription | null {
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const look = useAppSelector((state) => state.document.look);
  return useMemo(
    () => (galaxy ? fieldHostTuningOfDocument(galaxy, { ...look, model: 'map' }).geometry : null),
    [galaxy, look],
  );
}
