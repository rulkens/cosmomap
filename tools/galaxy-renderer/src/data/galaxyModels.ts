import type { GalaxyModelName } from '../../../../src/layers/milkyWay/@types/GalaxyModelName';

export const GALAXY_MODEL_NAMES: readonly GalaxyModelName[] = ['map', 'field', 'sprites'];

export const GALAXY_MODEL_LABELS: Readonly<Record<GalaxyModelName, string>> = {
  map: 'Map',
  field: 'Field',
  sprites: 'Sprites',
};

export const GALAXY_MODEL_HINTS: Readonly<Record<GalaxyModelName, string>> = {
  map: "Light and dust placed by the galaxy's own maps.",
  field: 'Smooth light and simulated dust, from the shape settings alone.',
  sprites: 'The first generator: a cloud of star and dust billboards.',
};
