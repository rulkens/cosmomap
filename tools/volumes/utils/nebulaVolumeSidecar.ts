import { volumeRowGeometry } from './volumeRowGeometry';
import type { NebulaVolumeSidecar } from '../../../src/layers/nebulae/@types/NebulaVolumeSidecar';
import type { VolumeChannelCoding } from '../../../src/layers/nebulae/@types/VolumeChannelCoding';
import type { VolumeChannelSource } from '../../@types/volumes/VolumeChannelSource';
import type { VolumePyramidFieldRow } from '../../@types/volumes/VolumePyramidFieldRow';

const codingOf = ({ codeCurve, codeTop }: VolumeChannelSource): VolumeChannelCoding => ({
  curve: codeCurve,
  top: codeTop.value,
});

/** The sidecar of a four-channel row: r, g and b share one top, alpha is extinction. */
export function nebulaVolumeSidecar(
  row: VolumePyramidFieldRow & { readonly channels: 'rgba' },
): NebulaVolumeSidecar {
  return {
    ...volumeRowGeometry(row),
    emission: codingOf(row.sources[0]),
    extinction: codingOf(row.sources[3]),
  };
}
