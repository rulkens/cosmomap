import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import { valueOfGalaxy } from './valueOfGalaxy';

/** `now` with the named values, and their sources, as `loaded` has them; the rest keeps its identity. */
export function withLoadedValues(
  now: Galaxy,
  loaded: Galaxy,
  names: readonly GalaxyValueName[],
): Galaxy {
  return names.reduce((galaxy, name) => {
    const [part, key] = name.split('.') as [keyof Galaxy, string | undefined];
    const value = valueOfGalaxy(loaded, name);
    return {
      ...galaxy,
      [part]: key === undefined ? value : { ...(galaxy[part] as object), [key]: value },
      sources: { ...galaxy.sources, [name]: loaded.sources[name] },
    };
  }, now);
}
