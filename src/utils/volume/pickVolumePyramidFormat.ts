import type { VolumeChannels } from '../../@types/data/volume/VolumeChannels';
import type { VolumePyramidFormatRow } from '../../@types/data/volume/VolumePyramidFormatRow';
import { VOLUME_PYRAMID_FORMATS } from '../../data/volume/volumePyramidFormats';

export function pickVolumePyramidFormat(
  features: ReadonlySet<string>,
  channels: VolumeChannels,
): VolumePyramidFormatRow {
  const row = VOLUME_PYRAMID_FORMATS[channels].find((r) =>
    r.features.every((f) => features.has(f)),
  );
  if (!row) throw new Error('pickVolumePyramidFormat: no format row accepts this device');
  return row;
}
