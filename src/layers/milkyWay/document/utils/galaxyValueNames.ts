import type { Galaxy } from '../../@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../@types/galaxy/GalaxyValueName';

const PARTS = ['disc', 'bulge', 'bar', 'halo', 'dust', 'maps'] as const;

/** Every name a `Galaxy` must state a source for. */
export function galaxyValueNames(galaxy: Pick<Galaxy, (typeof PARTS)[number]>): GalaxyValueName[] {
  return [
    'hubbleType',
    'radiusKpc',
    'arms',
    ...PARTS.flatMap((part) => Object.keys(galaxy[part]).map((key) => `${part}.${key}`)).filter(
      // Not a value of the galaxy: where its maps are kept.
      (name) => name !== 'maps.file',
    ),
  ] as GalaxyValueName[];
}
