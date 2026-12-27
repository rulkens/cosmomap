import type { NebulaPost } from '../engine/NebulaPost';
import type { BakeState } from './BakeState';
import type { LookState } from './LookState';
import type { NebulaState } from './NebulaState';
import type { RecipeState } from './RecipeState';
import type { UiState } from './UiState';

export type AppState = {
  readonly nebula: NebulaState;
  readonly look: LookState;
  readonly post: NebulaPost;
  readonly recipe: RecipeState;
  readonly bake: BakeState;
  readonly ui: UiState;
};
