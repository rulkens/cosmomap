import type { GalaxySliderKey } from '../../@types/data/GalaxySliderKey';
import { DEFAULT_SPIRAL_RECIPE } from '../../../../src/layers/milkyWay/document/data/defaultSpiralRecipe.constants';
import { isLegacyGalaxyKey } from './isLegacyGalaxyKey';

/** Where `applyGalaxyParams` puts a slider's knob: the store path its tip names. */
export function paramPathOf(key: GalaxySliderKey): string {
  if (isLegacyGalaxyKey(key)) return `document.look.sprites.legacy.${key}`;
  if (key === 'seed') return 'document.galaxy.now.seed';
  if (key in DEFAULT_SPIRAL_RECIPE) return `document.look.recipe.arms.${key}`;
  return `document.look.recipe.${key === 'diskScaleLenFrac' ? 'scaleLength' : key}`;
}
