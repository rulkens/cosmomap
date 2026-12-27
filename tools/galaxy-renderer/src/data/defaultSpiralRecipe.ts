import type { SpiralRecipe } from '../../../../src/layers/milkyWay/document/@types/look/SpiralRecipe';

/** The arm knobs a galaxy drawn from curves takes when the first one of them is set. */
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
