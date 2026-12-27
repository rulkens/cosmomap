import type { NebulaPost } from '../engine/NebulaPost';
import type { LookState } from './LookState';
import type { NebulaState } from './NebulaState';
import type { UiState } from './UiState';

export type AppState = {
  readonly nebula: NebulaState;
  readonly look: LookState;
  readonly post: NebulaPost;
  readonly ui: UiState;
};
