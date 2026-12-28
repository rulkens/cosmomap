import type { GalaxyModelName } from '../../../@types/GalaxyModelName';
import type { FieldLook } from './FieldLook';
import type { MapLook } from './MapLook';
import type { OldModelRecipe } from './OldModelRecipe';
import type { SpritesLook } from './SpritesLook';

/** How a galaxy is drawn: the model that draws it, and each model's own settings. */
export type GalaxyLook = {
  readonly model: GalaxyModelName;
  readonly recipe: OldModelRecipe;
  readonly map: MapLook;
  readonly field: FieldLook;
  readonly sprites: SpritesLook;
};
