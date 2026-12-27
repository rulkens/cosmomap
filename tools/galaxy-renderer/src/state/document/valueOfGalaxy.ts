import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';

/** The value `name` names, e.g. `bar.length`. */
export function valueOfGalaxy(galaxy: Galaxy, name: GalaxyValueName): unknown {
  return name
    .split('.')
    .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], galaxy);
}
