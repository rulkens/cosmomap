import type { Renderer } from '../../../../@types/rendering/Renderer';
import type { FieldRig } from '../stages/@types/FieldRig';
import type { GalaxyFieldRenderTargets } from '../@types/GalaxyFieldRenderTargets';
import type { FieldFrameTextures } from '../render/@types/FieldFrameTextures';
import type { FieldVolumeName } from '../volumes/@types/FieldVolumeName';
import { starGrainTexture } from '../volumes/utils/starGrainTexture';
import { fieldVolumeTexture } from '../volumes/utils/fieldVolumeTexture';

/** What a view's field draws bind beyond the field's own buffers: its dust targets and the baked volumes. */
export function fieldFrameTextures(
  rig: FieldRig,
  targets: GalaxyFieldRenderTargets,
): FieldFrameTextures {
  const volume = (name: FieldVolumeName): GPUTexture =>
    fieldVolumeTexture(rig.volumes, name) as GPUTexture;
  return {
    dustMap: targets.dustMap.view,
    dustTransmit: targets.dustTransmit.view,
    dustNoise: volume('dustNoise'),
    warpNoise: volume('warpNoise'),
    starGrain: starGrainTexture(rig.volumes),
  };
}
