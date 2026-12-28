import type { SpiralRecipe } from '../@types/look/SpiralRecipe';

/** A new document's arm knobs. Field and Sprites draw these formula arms, never the galaxy's curves. */
export const DEFAULT_SPIRAL_RECIPE: SpiralRecipe = {
  armCount: 2,
  armWinding: 0.5,
  armFalloff: 0.5,
  armEdgeVar: 0,
  armClump: 0,
  armWave: 0,
  armStart: 0.5,
  armAges: [1],
  asymSeed: 0,
  clumpSeed: 0,
  waveSeed: 0,
};
