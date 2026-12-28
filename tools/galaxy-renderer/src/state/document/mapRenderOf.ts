import type { MapLook } from '../../../../../src/layers/milkyWay/document/@types/look/MapLook';
import { FIELD_CALIBRATION } from '../../../../../src/layers/milkyWay/field/data/fieldCalibration';
import type { RenderSettings } from '../../../@types/engine/RenderSettings';

/** Map's own render settings, under the names the engine reads them by. */
export function mapRenderOf({ quality, sharpen }: MapLook): Partial<RenderSettings> {
  return {
    fieldDivisor: quality.light,
    dustDivisor: quality.dust,
    shellsDivisor: quality.glow,
    dustWindow: quality.nearClouds,
    dustShapeSize: quality.cloudShapeSize,
    dustWindowSize: quality.nearWindowSize,
    dustSharpen: sharpen,
    analyticExposure: FIELD_CALIBRATION.exposure,
  };
}
