import type { GalaxyFieldHost } from '../../../host/@types/GalaxyFieldHost';
import { ismMapResident } from '../../../ismMap/resident/utils/ismMapResident';
import { FIELD_VOLUME_NAMES } from '../../../volumes/data/fieldVolumeNames.constants';
import { fieldVolumeTexture } from '../../../volumes/utils/fieldVolumeTexture';

/** True when a complete picture of Map's is committed, over the noise bakes and its textures. */
export function mapDrawable({ rig, map }: GalaxyFieldHost): boolean {
  return (
    map!.state.committed !== null &&
    FIELD_VOLUME_NAMES.every((name) => fieldVolumeTexture(rig.volumes, name) !== undefined) &&
    ismMapResident(rig.ism)
  );
}
