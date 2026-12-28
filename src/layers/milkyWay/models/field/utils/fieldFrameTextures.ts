import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { Renderer } from '../../../../../@types/rendering/Renderer';
import type { FieldRig } from '../stages/@types/FieldRig';
import type { SplatRenderTargets } from '../../../splats/@types/SplatRenderTargets';
import type { IsmMapDef } from '../ismMap/@types/IsmMapDef';
import { ismTexture } from '../ismMap/resident/utils/ismTexture';
import type { SplatTextures } from '../../../splats/render/@types/SplatTextures';
import type { NoiseVolumeName } from '../../../splats/volumes/@types/NoiseVolumeName';
import { starGrainTexture } from '../../../splats/volumes/utils/starGrainTexture';
import { noiseVolumeTexture } from '../../../splats/volumes/utils/noiseVolumeTexture';

/** What a view's field draws bind beyond the field's own buffers: its dust targets, the baked volumes and the ISM's cartesian bake. */
export function fieldFrameTextures(
  rig: FieldRig,
  ism: Resourced<IsmMapDef>,
  targets: SplatRenderTargets,
): SplatTextures {
  const volume = (name: NoiseVolumeName): GPUTexture =>
    noiseVolumeTexture(rig.volumes, name) as GPUTexture;
  return {
    dustMap: targets.dustMap.view,
    dustTransmit: targets.dustTransmit.view,
    cartesian: ismTexture(ism, 'cartesian'),
    dustNoise: volume('dustNoise'),
    warpNoise: volume('warpNoise'),
    starGrain: starGrainTexture(rig.volumes) as GPUTexture,
  };
}
