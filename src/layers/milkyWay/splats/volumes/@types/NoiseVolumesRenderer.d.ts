import type { Renderer } from '../../../../../@types/rendering/Renderer';
import type { NoiseVolumesDef } from './NoiseVolumesDef';

/**
 * The field's baked volumes: a value of the bake specs and two keyed sets, the noise textures and
 * the star grain. The noise is filled by `bakeNoiseVolumes`, the grain by the `bakeStarGrain`
 * job, again whenever its contrast moves; both freed by `releaseNoiseVolumes`. "Baked" is every texture resident.
 */
export type NoiseVolumesRenderer = Renderer<NoiseVolumesDef>;
