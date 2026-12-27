import type { Galaxy } from '../../@types/galaxy/Galaxy';
import { FIELD_CALIBRATION } from '../../field/data/fieldCalibration';
import type { MapHostTuning } from '../../field/host/@types/MapHostTuning';
import { MAP_CALIBRATION } from '../../field/mapModel/data/mapCalibration.constants';
import type { GalaxyLook } from '../@types/look/GalaxyLook';

/** What a host builds Map from: the `Galaxy` itself, over the calibrated render. */
export function mapHostTuningOfDocument(galaxy: Galaxy, look: GalaxyLook): MapHostTuning {
  const { quality } = look.map;
  return {
    model: 'map',
    galaxy,
    look: look.map,
    render: {
      ...FIELD_CALIBRATION.render,
      ...MAP_CALIBRATION,
      dustWindow: quality.nearClouds,
      dustShapeSize: quality.cloudShapeSize,
      dustWindowSize: quality.nearWindowSize,
    },
  };
}
