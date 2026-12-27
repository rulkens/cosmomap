import type { GalaxyMeasureName } from '../../../../src/layers/milkyWay/document/@types/GalaxyMeasureName';

/** One slider of the Map panel over a `GALAXY_MEASURES` row; ranges are in the measure's unit. */
export type MeasureRow = {
  readonly name: GalaxyMeasureName;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly info?: string;
  /** Where the value sits in the `Galaxy`, when not at `name`. */
  readonly field?: string;
};
