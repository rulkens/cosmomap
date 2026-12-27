import type { DraftBakeRequest } from './DraftBakeRequest';

/** Where the endpoint reads and writes, and how it bakes; a test swaps all three. */
export type NebulaPluginOptions = {
  readonly recipeRoot?: string;
  readonly cacheRoot?: string;
  readonly bake?: (request: DraftBakeRequest) => Promise<void>;
};
