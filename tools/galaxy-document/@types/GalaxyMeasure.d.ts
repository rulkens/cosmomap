import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';

/** One value of a galaxy as a slider or read-out shows it, in `unit`. */
export type GalaxyMeasure = {
  readonly unit: 'kpc' | '°' | '%' | 'mag' | '× Milky Way' | 'arms' | 'ratio';
  /** Null when there is nothing there to show; the row is hidden. */
  readonly read: (galaxy: Galaxy) => number | null;
  /** Null when the value is shown and not editable. */
  readonly write: ((galaxy: Galaxy, value: number) => Galaxy) | null;
};
