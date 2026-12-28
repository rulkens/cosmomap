import { packPickWord } from '../../../../data/selectionEncoding';
import { seedIndexOfBody } from '../../../../utils/picking/seedIndexOfBody';
import { SEEDED_STAR_CATALOGS } from '../../seededStars/data/seededStarCatalogs';
import { S_STAR_ORBITAL_ELEMENTS } from '../../bodies/sStarOrbitalElements';
import type { StarCatalogRuntime } from '../../@types/StarCatalogRuntime';
import type { SceneBodyId } from '../../../../@types/scene/SceneBodyId';

/** The pick id of each S-star trail row's star, the same word its point or sphere stamps. */
export function sStarTrailPickIds(
  pickCodes: StarCatalogRuntime['pickCodes'],
): ReadonlyMap<SceneBodyId, number> {
  const code = pickCodes.pickCodeOf('sStar');
  return new Map(
    S_STAR_ORBITAL_ELEMENTS.map(({ id }) => [
      id,
      packPickWord(code, seedIndexOfBody(id, SEEDED_STAR_CATALOGS.sStar)),
    ]),
  );
}
