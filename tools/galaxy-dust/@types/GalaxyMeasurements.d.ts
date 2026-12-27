import type { GalaxyReadoutName } from '../../../src/layers/milkyWay/document/@types/GalaxyReadoutName';
import type { GalaxyValueName } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import type { GalaxyMeasurement } from './GalaxyMeasurement';

/** `<id>/measured/<tool>.json`. */
export type GalaxyMeasurements = {
  /**
   * `luminosity`: the whole galaxy's light seen face on, Milky Way = 1. `dimming`: its light before
   * dust over that, as the renderer draws it.
   */
  readonly [Name in
    | GalaxyValueName
    | GalaxyReadoutName
    | 'luminosity'
    | 'dimming']?: GalaxyMeasurement;
};
