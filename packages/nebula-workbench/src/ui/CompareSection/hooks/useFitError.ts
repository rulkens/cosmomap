import { useEffect, useState } from 'react';
import type { NebulaVolumeChoice } from '../../../../@types/engine/NebulaVolumeChoice';
import { nebulaBakeUrl } from '../../../utils/nebulaBakeUrl';

/** The bake's mean colour error per level, from its `bake.json`; null when there is none. */
export function useFitError(
  id: string,
  choice: NebulaVolumeChoice,
  stamp: number,
): Readonly<Record<string, number>> | null {
  const [fitError, setFitError] = useState<Readonly<Record<string, number>> | null>(null);

  useEffect(() => {
    let stale = false;
    setFitError(null);
    fetch(nebulaBakeUrl(id, choice, 'bake.json'), { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((bake) => {
        if (!stale) setFitError(bake?.fitError ?? null);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [id, choice, stamp]);

  return fitError;
}
