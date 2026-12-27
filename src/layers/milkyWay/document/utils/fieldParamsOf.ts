import { indexedCurves } from '../../../../utils/galaxy/structure/curves/indexedCurves';
import type { GalaxyLegacyParams } from '../../../../@types/galaxy/GalaxyLegacyParams';
import type { GalaxyParams } from '../../../../@types/galaxy/GalaxyParams';
import { radToDeg } from '../../../../utils/math/radToDeg';
import type { Galaxy } from '../../@types/galaxy/Galaxy';
import type { OldModelRecipe } from '../@types/look/OldModelRecipe';
import { shapeParamOf } from './shape/shapeParamOf';

/**
 * The old generators' knobs for a galaxy: what Field and Sprites draw it from. Its sizes come from
 * `galaxy`, how they paint it from `recipe`.
 *
 * @note `hubbleType` picks the old generators' family, so it must be a Hubble type they know.
 */
export function fieldParamsOf(
  galaxy: Galaxy,
  recipe: OldModelRecipe,
  legacy: Required<GalaxyLegacyParams>,
): GalaxyParams {
  const { radiusKpc, disc, bulge, bar } = galaxy;
  let arms;
  if (recipe.arms.kind === 'curves') {
    arms = { tracedCurves: indexedCurves(galaxy.arms) };
  } else {
    const { kind: _, ...knobs } = recipe.arms;
    arms = knobs;
  }
  return {
    type: galaxy.hubbleType,
    shared: {
      ...arms,
      seed: galaxy.seed,
      radius: shapeParamOf('radiusKpc', radiusKpc, radiusKpc),
      diskThickness: shapeParamOf('disc.height', disc.height * radiusKpc, radiusKpc),
      diskScaleLenFrac: recipe.scaleLength,
      bulgeSize: shapeParamOf('bulge.radius', bulge.radius * radiusKpc, radiusKpc),
      bulgeFalloff: recipe.bulgeFalloff,
      barStrength: shapeParamOf('bar.length', bar.length * radiusKpc, radiusKpc),
      barAngleDeg: radToDeg(bar.angle),
      warpStrength: shapeParamOf(
        'disc.warp.angle',
        radToDeg(Math.atan(disc.warp.height)),
        radiusKpc,
      ),
      warpTwist: disc.warp.twist,
      warpStart: disc.warp.start,
      irregularity: recipe.irregularity,
      youngStars: recipe.youngStars,
      metallicity: recipe.metallicity,
    },
    legacy,
  };
}
