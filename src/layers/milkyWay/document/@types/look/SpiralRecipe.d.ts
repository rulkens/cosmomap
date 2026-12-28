import type { GalaxySharedParams } from '../../../../../@types/galaxy/GalaxySharedParams';

/** The old generator's arm knobs and its three arm seeds, all stated. */
export type SpiralRecipe = Readonly<
  Required<
    Pick<
      GalaxySharedParams,
      | 'armCount'
      | 'armWinding'
      | 'armFalloff'
      | 'armEdgeVar'
      | 'armClump'
      | 'armWave'
      | 'armStart'
      | 'armAges'
      | 'asymSeed'
      | 'clumpSeed'
      | 'waveSeed'
    >
  >
>;
