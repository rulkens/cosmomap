import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import type { GalaxyValueOf } from '../@types/GalaxyValueOf';

/** `galaxy` with one value set and its source marked `edited`; the rest keeps its identity. */
export function editGalaxy<N extends GalaxyValueName>(
  galaxy: Galaxy,
  name: N,
  value: GalaxyValueOf<N>,
): Galaxy {
  const [part, key] = name.split('.') as [keyof Galaxy, string | undefined];
  return {
    ...galaxy,
    [part]: key === undefined ? value : { ...(galaxy[part] as object), [key]: value },
    sources: { ...galaxy.sources, [name]: { kind: 'edited', from: 'by hand' } },
  };
}
