import type { FilmSettings } from '../../@types/settings/FilmSettings';

/** The colour strength galaxies draw at: the film look's dial, the measured colour without it. */
export function filmColourStrength(film: FilmSettings): number {
  return film.enabled ? film.colourStrength : 1;
}
